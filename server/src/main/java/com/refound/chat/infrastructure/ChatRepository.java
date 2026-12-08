package com.refound.chat.infrastructure;

import static com.refound.common.Times.utc;

import com.refound.common.GeoPoint;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Bảng {@code chat_messages} (02 §2.2): tin của claim ({@code claim_id}) hoặc của lượt quét nhãn ({@code scan_id}). */
@Repository
public class ChatRepository {

    /** Nội dung một tin: đúng một trong ba ô khác null (ràng buộc {@code chat_messages_content_ck}). */
    public record Content(String body, String imagePath, GeoPoint location) {}

    public record Message(long id, UUID senderId, Content content, Instant createdAt) {}

    private final JdbcTemplate jdbc;

    public ChatRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Tin nhắn có id lớn hơn {@code afterId} (null là từ đầu), cũ trước. */
    public List<Message> list(UUID claimId, Long afterId, int limit) {
        return list("claim_id", claimId, afterId, limit);
    }

    /** Như {@link #list(UUID, Long, int)}, cho chat của một lượt quét nhãn. */
    public List<Message> listScan(long scanId, Long afterId, int limit) {
        return list("scan_id", scanId, afterId, limit);
    }

    private List<Message> list(String thread, Object threadId, Long afterId, int limit) {
        return jdbc.query("select id, sender_id, body, image_path, st_y(location::geometry) as lat,"
                + " st_x(location::geometry) as lng, created_at from refound.chat_messages where " + thread
                + " = ? and id > ? order by id limit ?",
                (rs, i) -> {
                    double lat = rs.getDouble("lat");
                    GeoPoint at = rs.wasNull() ? null : new GeoPoint(lat, rs.getDouble("lng"));
                    return new Message(rs.getLong("id"), rs.getObject("sender_id", UUID.class),
                            new Content(rs.getString("body"), rs.getString("image_path"), at),
                            rs.getObject("created_at", OffsetDateTime.class).toInstant());
                },
                threadId, afterId == null ? 0 : afterId, limit);
    }

    /**
     * Ghi tin chỉ khi claim vẫn {@code accepted} lúc ghi (giữa lúc kiểm và lúc ghi claim có thể vừa xong hoặc bị hủy).
     *
     * @return tin vừa ghi, rỗng nếu claim không còn {@code accepted}
     */
    public Optional<Message> insert(UUID claimId, UUID senderId, Content content, Instant now) {
        return insert("claim_id", claimId, "select 1 from refound.claims where id = ? and status = 'accepted'",
                senderId, content, now);
    }

    /**
     * Ghi tin vào chat của lượt quét nếu lượt quét còn (chủ có thể vừa xóa nhãn).
     *
     * @return tin vừa ghi, rỗng nếu lượt quét không còn
     */
    public Optional<Message> insertScan(long scanId, UUID senderId, Content content, Instant now) {
        return insert("scan_id", scanId, "select 1 from refound.tag_scans where id = ?", senderId, content, now);
    }

    private Optional<Message> insert(String thread, Object threadId, String guard, UUID senderId, Content content,
            Instant now) {
        GeoPoint at = content.location();
        // st_makepoint là hàm strict: tọa độ null thì location null
        return jdbc.query("insert into refound.chat_messages (" + thread
                + ", sender_id, body, image_path, location, created_at)"
                + " select ?, ?, ?, ?, st_setsrid(st_makepoint(?::float8, ?::float8), 4326)::geography, ?"
                + " where exists (" + guard + ") returning id",
                (rs, i) -> new Message(rs.getLong("id"), senderId, content, now),
                threadId, senderId, content.body(), content.imagePath(), at == null ? null : at.lng(),
                at == null ? null : at.lat(), utc(now), threadId).stream().findFirst();
    }
}
