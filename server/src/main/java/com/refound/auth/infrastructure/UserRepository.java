package com.refound.auth.infrastructure;

import static com.refound.common.Times.utc;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.auth.domain.NotificationPrefs;
import com.refound.auth.domain.User;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

/** Bảng {@code refound.users} (02 §2.2). Ghi tên schema đầy đủ vì kết nối test không có {@code currentSchema}. */
@Repository
public class UserRepository {

    private static final String COLUMNS = "id, firebase_uid, display_name, avatar_path, role, status, reputation, "
            + "notification_prefs::text as notification_prefs";

    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final RowMapper<User> mapper;

    public UserRepository(JdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
        this.mapper = this::map;
    }

    public Optional<User> findById(UUID id) {
        return jdbc.query("select " + COLUMNS + " from refound.users where id = ?", mapper, id).stream().findFirst();
    }

    public Optional<User> findByFirebaseUid(String uid) {
        return jdbc.query("select " + COLUMNS + " from refound.users where firebase_uid = ?", mapper, uid)
                .stream().findFirst();
    }

    /** Tạo user mới; rỗng nếu {@code firebase_uid} đã có (hai lần đăng nhập đầu chạy song song). */
    public Optional<User> insertIfAbsent(String firebaseUid, String displayName) {
        return jdbc.query(
                        "insert into refound.users (firebase_uid, display_name) values (?, ?) "
                                + "on conflict (firebase_uid) do nothing returning " + COLUMNS,
                        mapper, firebaseUid, displayName)
                .stream().findFirst();
    }

    /** Một truy vấn theo khóa chính cho mỗi request (ADR-05, 03 §3.3). */
    public Optional<StatusAndRole> findStatusAndRole(UUID id) {
        return jdbc.query("select status, role from refound.users where id = ?",
                        (rs, i) -> new StatusAndRole(rs.getString("status"), rs.getString("role")), id)
                .stream().findFirst();
    }

    public void updateDisplayName(UUID id, String displayName) {
        jdbc.update("update refound.users set display_name = ? where id = ?", displayName, id);
    }

    public void updateNotificationPrefs(UUID id, NotificationPrefs prefs) {
        try {
            jdbc.update("update refound.users set notification_prefs = ?::jsonb where id = ?",
                    json.writeValueAsString(prefs), id);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e); // record 4 boolean luôn ghi được thành JSON
        }
    }

    public void updateAvatarPath(UUID id, String avatarPath) {
        jdbc.update("update refound.users set avatar_path = ? where id = ?", avatarPath, id);
    }

    /**
     * V16, gọi trong một transaction: ẩn danh hóa user ({@code status = deleted} nên JWT cũ bị chặn ở
     * {@code UserStatusFilter}), bỏ push token và hộp thông báo, xóa mềm mọi tin, xóa tin nhắn người này gửi.
     * Claim và bàn giao giữ nguyên cho người kia.
     *
     * @return đường dẫn ảnh cần xóa khỏi Storage sau khi commit: ảnh đại diện và ảnh của các tin nhắn bị xóa theo
     */
    public List<String> deleteAccount(UUID id, String placeholderUid, String deletedName, Instant now) {
        // tin người này gửi, và mọi tin trong chat nhãn QR mà người này quét hoặc làm chủ (xóa theo lượt quét)
        List<String> images = jdbc.queryForList("""
                select image_path from refound.chat_messages where image_path is not null and (sender_id = ?
                  or scan_id in (select s.id from refound.tag_scans s join refound.tags t on t.id = s.tag_id
                                 where s.scanner_id = ? or t.owner_id = ?))
                union all
                select avatar_path from refound.users where id = ? and avatar_path is not null
                union all
                select u.path from refound.item_images im join refound.items i on i.id = im.item_id,
                  unnest(array[im.full_path, im.thumb_path, im.cover_full_path, im.cover_thumb_path]) as u(path)
                where i.author_id = ? and u.path is not null
                """, String.class, id, id, id, id, id);
        // ảnh tin (có thể là ảnh giấy tờ), nhận diện kín và câu hỏi kín đi cùng tài khoản; dòng tin giữ lại (V16)
        // vì claim của người kia còn trỏ tới
        jdbc.update("delete from refound.item_images where item_id in (select id from refound.items where author_id = ?)", id);
        jdbc.update("delete from refound.item_identifiers where item_id in (select id from refound.items where author_id = ?)", id);
        jdbc.update("delete from refound.verification_secrets where item_id in (select id from refound.items where author_id = ?)", id);
        jdbc.update("delete from refound.identity_submissions where user_id = ?", id);
        jdbc.update("""
                update refound.users set firebase_uid = ?, display_name = ?, avatar_path = null, status = 'deleted',
                  notification_prefs = '{}'::jsonb
                where id = ?
                """, placeholderUid, deletedName, id);
        jdbc.update("delete from refound.push_tokens where user_id = ?", id);
        jdbc.update("delete from refound.notifications where user_id = ?", id);
        jdbc.update("delete from refound.chat_messages where sender_id = ?", id);
        jdbc.update("delete from refound.tag_scans where scanner_id = ?", id);
        jdbc.update("delete from refound.tags where owner_id = ?", id); // lượt quét trên nhãn xóa theo (cascade)
        jdbc.update("update refound.items set deleted_at = ?, updated_at = ? where author_id = ? and deleted_at is null",
                utc(now), utc(now), id);
        return images;
    }

    public record StatusAndRole(String status, String role) {}

    private User map(ResultSet rs, int row) throws SQLException {
        return new User(
                rs.getObject("id", UUID.class),
                rs.getString("firebase_uid"),
                rs.getString("display_name"),
                rs.getString("avatar_path"),
                rs.getString("role"),
                rs.getString("status"),
                rs.getInt("reputation"),
                NotificationPrefs.from(parse(rs.getString("notification_prefs"))));
    }

    private Map<String, Object> parse(String prefs) {
        try {
            return json.readValue(prefs, new TypeReference<>() {});
        } catch (Exception e) {
            throw new IllegalStateException("notification_prefs không phải JSON object", e);
        }
    }
}
