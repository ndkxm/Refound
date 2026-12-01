package com.refound.moderation.infrastructure;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Bảng {@code reports} (02 §2.2) và khóa tài khoản (FR-AUTH-03). */
@Repository
public class ModerationRepository {

    private final JdbcTemplate jdbc;

    public ModerationRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Một người báo một tin một lần: trùng thì unique index ném {@code DuplicateKeyException}. */
    public void insertItemReport(UUID itemId, UUID reporterId, String reason) {
        jdbc.update("insert into refound.reports (item_id, reporter_id, reason) values (?, ?, ?)",
                itemId, reporterId, reason);
    }

    /** I10: số người khác nhau (không phải tác giả) đang có báo cáo {@code open} trên tin. */
    public int openReporters(UUID itemId, UUID authorId) {
        Integer n = jdbc.queryForObject("""
                select count(distinct reporter_id) from refound.reports
                where item_id = ? and status = 'open' and reporter_id <> ?
                """, Integer.class, itemId, authorId);
        return n == null ? 0 : n;
    }

    /** I11 → {@code invalid}, I12 → {@code valid}. */
    public void closeItemReports(UUID itemId, String status) {
        jdbc.update("update refound.reports set status = ? where item_id = ? and status = 'open'", status, itemId);
    }

    /**
     * Một dòng hàng chờ admin. Báo cáo tin có {@code itemId}, {@code authorId}; báo cáo claim (C5, C7) có
     * {@code claimId}, {@code claimantId}, {@code finderId}.
     */
    public record Report(
            UUID id, UUID itemId, String itemStatus, UUID authorId, UUID claimId, String claimStatus, UUID claimantId,
            UUID finderId, UUID reporterId, String reason, String status, Instant createdAt) {}

    public List<Report> list(String status, int limit) {
        return jdbc.query("""
                select r.id, r.item_id, i.status as item_status, i.author_id, r.claim_id, c.status as claim_status,
                  c.claimant_id, c.finder_id, r.reporter_id, r.reason, r.status, r.created_at
                from refound.reports r
                  left join refound.items i on i.id = r.item_id
                  left join refound.claims c on c.id = r.claim_id
                where r.status = ?
                order by r.created_at, r.id limit ?
                """, (rs, i) -> new Report(
                rs.getObject("id", UUID.class),
                rs.getObject("item_id", UUID.class),
                rs.getString("item_status"),
                rs.getObject("author_id", UUID.class),
                rs.getObject("claim_id", UUID.class),
                rs.getString("claim_status"),
                rs.getObject("claimant_id", UUID.class),
                rs.getObject("finder_id", UUID.class),
                rs.getObject("reporter_id", UUID.class),
                rs.getString("reason"),
                rs.getString("status"),
                rs.getObject("created_at", OffsetDateTime.class).toInstant()), status, limit);
    }

    /**
     * FR-AUTH-03: khóa / mở khóa. Không khóa tài khoản admin, không đụng tài khoản đã xóa.
     *
     * @return false nếu không có người dùng phù hợp
     */
    public boolean setUserStatus(UUID userId, String from, String to) {
        return jdbc.update("""
                update refound.users set status = ? where id = ? and status = ? and role <> 'admin'
                """, to, userId, from) == 1;
    }
}
