package com.refound.moderation.infrastructure;

import static com.refound.common.Times.utc;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** {@code reputation_events} (lịch sử) và cột {@code users.reputation} (tổng, đọc nhanh cho BR-05). */
@Repository
public class ReputationRepository {

    private final JdbcTemplate jdbc;

    public ReputationRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record Event(long id, int delta, String reason, UUID claimId, Instant createdAt) {}

    /** Lịch sử của một người, mới trước. */
    public List<Event> list(UUID userId, int limit) {
        return jdbc.query("""
                select id, delta, reason, claim_id, created_at from refound.reputation_events
                where user_id = ? order by id desc limit ?
                """, (rs, i) -> new Event(rs.getLong("id"), rs.getInt("delta"), rs.getString("reason"),
                rs.getObject("claim_id", UUID.class), rs.getObject("created_at", OffsetDateTime.class).toInstant()),
                userId, limit);
    }

    /** {@code finderId} đã từng được cộng điểm bàn giao QR cho một claim của {@code claimantId}. */
    public boolean qrRewardedFor(UUID finderId, UUID claimantId) {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                select exists (select 1 from refound.reputation_events e join refound.claims c on c.id = e.claim_id
                               where e.user_id = ? and e.reason = 'handover_qr' and c.claimant_id = ?)
                """, Boolean.class, finderId, claimantId));
    }

    public void add(UUID userId, int delta, String reason, UUID claimId, Instant now) {
        jdbc.update("""
                insert into refound.reputation_events (user_id, delta, reason, claim_id, created_at)
                values (?, ?, ?, ?, ?)
                """, userId, delta, reason, claimId, utc(now));
        jdbc.update("update refound.users set reputation = reputation + ? where id = ?", delta, userId);
    }
}
