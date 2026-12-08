package com.refound.chat.infrastructure;

import static com.refound.common.Times.utc;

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

    public record Message(long id, UUID senderId, String body, Instant createdAt) {}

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
        return jdbc.query("select id, sender_id, body, created_at from refound.chat_messages where " + thread
                + " = ? and id > ? order by id limit ?",
                (rs, i) -> new Message(rs.getLong("id"), rs.getObject("sender_id", UUID.class),
                rs.getString("body"), rs.getObject("created_at", OffsetDateTime.class).toInstant()),
                threadId, afterId == null ? 0 : afterId, limit);
    }

    /**
     * Ghi tin chỉ khi claim vẫn {@code accepted} lúc ghi (giữa lúc kiểm và lúc ghi claim có thể vừa xong hoặc bị hủy).
     *
     * @return tin vừa ghi, rỗng nếu claim không còn {@code accepted}
     */
    public Optional<Message> insert(UUID claimId, UUID senderId, String body, Instant now) {
        return jdbc.query("""
                insert into refound.chat_messages (claim_id, sender_id, body, created_at)
                select ?, ?, ?, ? where exists (select 1 from refound.claims where id = ? and status = 'accepted')
                returning id
                """, (rs, i) -> new Message(rs.getLong("id"), senderId, body, now),
                claimId, senderId, body, utc(now), claimId).stream().findFirst();
    }

    /**
     * Ghi tin vào chat của lượt quét nếu lượt quét còn (chủ có thể vừa xóa nhãn).
     *
     * @return tin vừa ghi, rỗng nếu lượt quét không còn
     */
    public Optional<Message> insertScan(long scanId, UUID senderId, String body, Instant now) {
        return jdbc.query("""
                insert into refound.chat_messages (scan_id, sender_id, body, created_at)
                select ?, ?, ?, ? where exists (select 1 from refound.tag_scans where id = ?)
                returning id
                """, (rs, i) -> new Message(rs.getLong("id"), senderId, body, now),
                scanId, senderId, body, utc(now), scanId).stream().findFirst();
    }
}
