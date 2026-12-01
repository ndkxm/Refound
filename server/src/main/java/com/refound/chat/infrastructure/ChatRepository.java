package com.refound.chat.infrastructure;

import static com.refound.common.Times.utc;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Bảng {@code chat_messages} (02 §2.2). */
@Repository
public class ChatRepository {

    public record Message(long id, UUID senderId, String body, Instant createdAt) {}

    private final JdbcTemplate jdbc;

    public ChatRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Tin nhắn có id lớn hơn {@code afterId} (null là từ đầu), cũ trước. */
    public List<Message> list(UUID claimId, Long afterId, int limit) {
        return jdbc.query("""
                select id, sender_id, body, created_at from refound.chat_messages
                where claim_id = ? and id > ? order by id limit ?
                """, (rs, i) -> new Message(rs.getLong("id"), rs.getObject("sender_id", UUID.class),
                rs.getString("body"), rs.getObject("created_at", OffsetDateTime.class).toInstant()),
                claimId, afterId == null ? 0 : afterId, limit);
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
}
