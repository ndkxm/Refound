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

    /** I11 → {@code invalid}, I12 → {@code valid}; trả về số báo cáo vừa đóng. */
    public int closeItemReports(UUID itemId, String status) {
        return jdbc.update("update refound.reports set status = ? where item_id = ? and status = 'open'", status, itemId);
    }

    /**
     * Báo cáo claim đã xem xong → {@code invalid}. Claim đang {@code disputed} phải đi qua C8 ({@code resolve}),
     * không đóng ở đây, nếu không tranh chấp mất khỏi hàng chờ mà claim vẫn kẹt.
     *
     * @return số báo cáo vừa đóng
     */
    public int dismissClaimReports(UUID claimId) {
        return jdbc.update("""
                update refound.reports set status = 'invalid'
                where claim_id = ? and status = 'open'
                  and not exists (select 1 from refound.claims where id = ? and status = 'disputed')
                """, claimId, claimId);
    }

    /**
     * Một dòng hàng chờ admin. Báo cáo tin có {@code itemId}, {@code authorId}; báo cáo claim (C5, C7) có
     * {@code claimId}, {@code claimantId}, {@code finderId}.
     */
    public record Report(
            UUID id, UUID itemId, String itemStatus, String itemType, String itemCategory, String itemDescription,
            UUID authorId, String authorName, UUID claimId, String claimStatus, UUID claimantId, String claimantName,
            UUID finderId, String finderName, UUID reporterId, String reason, String status, Instant createdAt) {}

    public List<Report> list(String status, int limit) {
        return jdbc.query("""
                select r.id, r.item_id, i.status as item_status, i.type as item_type, i.category as item_category,
                  left(i.description, 200) as item_description, i.author_id, au.display_name as author_name,
                  r.claim_id, c.status as claim_status, c.claimant_id, cu.display_name as claimant_name, c.finder_id,
                  fu.display_name as finder_name, r.reporter_id, r.reason, r.status, r.created_at
                from refound.reports r
                  left join refound.items i on i.id = r.item_id
                  left join refound.users au on au.id = i.author_id
                  left join refound.claims c on c.id = r.claim_id
                  left join refound.users cu on cu.id = c.claimant_id
                  left join refound.users fu on fu.id = c.finder_id
                where r.status = ?
                order by r.created_at, r.id limit ?
                """, (rs, i) -> new Report(
                rs.getObject("id", UUID.class),
                rs.getObject("item_id", UUID.class),
                rs.getString("item_status"),
                rs.getString("item_type"),
                rs.getString("item_category"),
                rs.getString("item_description"),
                rs.getObject("author_id", UUID.class),
                rs.getString("author_name"),
                rs.getObject("claim_id", UUID.class),
                rs.getString("claim_status"),
                rs.getObject("claimant_id", UUID.class),
                rs.getString("claimant_name"),
                rs.getObject("finder_id", UUID.class),
                rs.getString("finder_name"),
                rs.getObject("reporter_id", UUID.class),
                rs.getString("reason"),
                rs.getString("status"),
                rs.getObject("created_at", OffsetDateTime.class).toInstant()), status, limit);
    }

    /** Tài khoản đang bị khóa, để admin mở lại (FR-AUTH-03). */
    public List<UUID> lockedUserIds(int limit) {
        return jdbc.queryForList("""
                select id from refound.users where status = 'locked' order by display_name, id limit ?
                """, UUID.class, limit);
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
