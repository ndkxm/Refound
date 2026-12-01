package com.refound.moderation.infrastructure;

import static com.refound.common.Times.utc;

import java.time.Instant;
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

    public void add(UUID userId, int delta, String reason, UUID claimId, Instant now) {
        jdbc.update("""
                insert into refound.reputation_events (user_id, delta, reason, claim_id, created_at)
                values (?, ?, ?, ?, ?)
                """, userId, delta, reason, claimId, utc(now));
        jdbc.update("update refound.users set reputation = reputation + ? where id = ?", delta, userId);
    }
}
