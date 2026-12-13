package com.refound.notification.infrastructure;

import static com.refound.common.Times.utc;

import com.refound.notification.domain.NotificationType;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Bảng {@code notifications}, {@code push_tokens} (02 §2.2). Mọi câu đọc/ghi đều lọc theo {@code user_id}. */
@Repository
public class NotificationRepository {

    /** Một dòng hộp thư; {@code targetId} là {@code payload.id}. */
    public record Row(long id, NotificationType type, String targetId, Instant readAt, Instant createdAt) {}

    private final JdbcTemplate jdbc;

    public NotificationRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public long insert(UUID userId, NotificationType type, String targetId, Instant now) {
        return jdbc.queryForObject("""
                insert into refound.notifications (user_id, type, payload, created_at)
                values (?, ?, jsonb_build_object('screen', ?::text, 'id', ?::text), ?)
                returning id
                """, Long.class, userId, type.db(), type.screen(), targetId, utc(now));
    }

    /** Mới trước; {@code beforeId} là con trỏ trang (id tăng dần theo lúc tạo). */
    public List<Row> list(UUID userId, Long beforeId, int limit) {
        return jdbc.query("""
                select id, type, payload->>'id' as target_id, read_at, created_at from refound.notifications
                where user_id = ? and (?::bigint is null or id < ?)
                order by id desc limit ?
                """, NotificationRepository::map, userId, beforeId, beforeId, limit);
    }

    /** Thông báo chưa đọc mới nhất cùng loại, cùng đối tượng (gộp tin nhắn chat trong hộp thư, P1-09). */
    public Optional<Long> unreadId(UUID userId, NotificationType type, String targetId) {
        return jdbc.queryForList("""
                select id from refound.notifications
                where user_id = ? and type = ? and payload->>'id' = ? and read_at is null
                order by id desc limit 1
                """, Long.class, userId, type.db(), targetId).stream().findFirst();
    }

    public int unreadCount(UUID userId) {
        Integer n = jdbc.queryForObject(
                "select count(*) from refound.notifications where user_id = ? and read_at is null", Integer.class, userId);
        return n == null ? 0 : n;
    }

    /** @return false nếu thông báo không có hoặc của người khác (đã đọc rồi thì vẫn true) */
    public boolean markRead(UUID userId, long id, Instant now) {
        return jdbc.update("""
                update refound.notifications set read_at = coalesce(read_at, ?) where id = ? and user_id = ?
                """, utc(now), id, userId) == 1;
    }

    public void markTargetRead(UUID userId, NotificationType type, String targetId, Instant now) {
        jdbc.update("""
                update refound.notifications set read_at = ?
                where user_id = ? and type = ? and payload->>'id' = ? and read_at is null
                """, utc(now), userId, type.db(), targetId);
    }

    public void markAllRead(UUID userId, Instant now) {
        jdbc.update("update refound.notifications set read_at = ? where user_id = ? and read_at is null", utc(now), userId);
    }

    public void deleteAll(UUID userId) {
        jdbc.update("delete from refound.notifications where user_id = ?", userId);
    }

    public List<String> pushTokens(UUID userId) {
        return jdbc.queryForList("select token from refound.push_tokens where user_id = ?", String.class, userId);
    }

    /** Một máy đổi người dùng thì token chuyển chủ (upsert theo token). */
    public void savePushToken(UUID userId, String token, Instant now) {
        jdbc.update("""
                insert into refound.push_tokens (token, user_id, updated_at) values (?, ?, ?)
                on conflict (token) do update set user_id = excluded.user_id, updated_at = excluded.updated_at
                """, token, userId, utc(now));
    }

    /** Chỉ xóa token của chính mình: biết token của máy người khác cũng không gỡ được. */
    public void deletePushToken(UUID userId, String token) {
        jdbc.update("delete from refound.push_tokens where token = ? and user_id = ?", token, userId);
    }

    private static Row map(ResultSet rs, int row) throws SQLException {
        OffsetDateTime readAt = rs.getObject("read_at", OffsetDateTime.class);
        return new Row(rs.getLong("id"), NotificationType.fromDb(rs.getString("type")), rs.getString("target_id"),
                readAt == null ? null : readAt.toInstant(), rs.getObject("created_at", OffsetDateTime.class).toInstant());
    }
}
