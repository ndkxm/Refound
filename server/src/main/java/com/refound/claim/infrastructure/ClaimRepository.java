package com.refound.claim.infrastructure;

import static com.refound.common.Times.utc;

import com.refound.claim.domain.Claim;
import com.refound.claim.domain.ClaimStatus;
import com.refound.common.Cursor;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Bảng {@code claims}, {@code handovers}, báo cáo theo claim trong {@code reports} (02 §2.2). */
@Repository
public class ClaimRepository {

    private static final String COLUMNS = """
            id, found_item_id, lost_item_id, claimant_id, finder_id, status, answer, reject_reason, cancel_reason,
            created_at, updated_at
            """;

    private final JdbcTemplate jdbc;

    public ClaimRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Claim> findById(UUID id) {
        return jdbc.query("select " + COLUMNS + " from refound.claims where id = ?", ClaimRepository::map, id)
                .stream().findFirst();
    }

    /** Vai trò khi liệt kê: claim mình gửi, claim trên tin mình nhặt được, hoặc cả hai ({@code null}). */
    public enum Role {
        CLAIMANT,
        FINDER
    }

    /** {@code GET /claims}: claim của mình, mới cập nhật trước. */
    public List<Claim> listMine(UUID me, Role role, ClaimStatus status, Cursor after, int limit) {
        StringBuilder sql = new StringBuilder("select " + COLUMNS + " from refound.claims where ");
        List<Object> args = new ArrayList<>();
        if (role == Role.CLAIMANT) {
            sql.append("claimant_id = ?");
            args.add(me);
        } else if (role == Role.FINDER) {
            sql.append("finder_id = ?");
            args.add(me);
        } else {
            sql.append("(claimant_id = ? or finder_id = ?)");
            args.add(me);
            args.add(me);
        }
        if (status != null) {
            sql.append(" and status = ?");
            args.add(status.db());
        }
        if (after != null) {
            sql.append(" and (updated_at, id) < (?, ?)");
            args.add(utc(after.at()));
            args.add(after.id());
        }
        sql.append(" order by updated_at desc, id desc limit ?");
        args.add(limit);
        return jdbc.query(sql.toString(), ClaimRepository::map, args.toArray());
    }

    /** BR-05: số lần người này bị từ chối trên tin này. */
    public int rejectedCount(UUID foundItemId, UUID claimantId) {
        Integer n = jdbc.queryForObject(
                "select count(*) from refound.claims where found_item_id = ? and claimant_id = ? and status = 'rejected'",
                Integer.class, foundItemId, claimantId);
        return n == null ? 0 : n;
    }

    /**
     * Hai người có chặn nhau không, chiều nào cũng tính (03 §3.5, BR-15).
     * shortcut: đọc thẳng {@code user_blocks} vì module moderation chưa có service; chuyển sang service khi làm R03.
     */
    public boolean blockedEitherWay(UUID a, UUID b) {
        Boolean blocked = jdbc.queryForObject("""
                select exists (select 1 from refound.user_blocks
                               where (blocker_id = ? and blocked_id = ?) or (blocker_id = ? and blocked_id = ?))
                """, Boolean.class, a, b, b, a);
        return Boolean.TRUE.equals(blocked);
    }

    /**
     * C1: ghi claim {@code submitted} chỉ khi tin vẫn là {@code found}, {@code open}, chưa xóa ở thời điểm ghi
     * (giữa lúc kiểm và lúc ghi tin có thể vừa đổi). {@code for share}: tin đang bị đóng/xóa thì chờ transaction đó xong
     * rồi kiểm lại, nếu không claim mới lọt qua sau khi C4b đã từ chối các claim cũ. Claim mở trùng thì unique index ném
     * {@code DuplicateKeyException}.
     *
     * @return false nếu tin không còn nhận claim
     */
    public boolean insert(Claim c) {
        return jdbc.update("""
                insert into refound.claims (id, found_item_id, lost_item_id, claimant_id, finder_id, status, answer,
                  created_at, updated_at)
                select ?, ?, ?, ?, ?, 'submitted', ?, ?, ?
                where exists (select 1 from refound.items
                              where id = ? and type = 'found' and status = 'open' and deleted_at is null
                              for share)
                """,
                c.id(), c.foundItemId(), c.lostItemId(), c.claimantId(), c.finderId(), c.answer(),
                utc(c.createdAt()), utc(c.updatedAt()), c.foundItemId()) == 1;
    }

    /**
     * Đổi trạng thái {@code from → to} nếu claim vẫn ở {@code from} (05: {@code UPDATE ... WHERE status}).
     * C2 vỡ unique index "mỗi tin một claim accepted" thì ném {@code DuplicateKeyException}.
     *
     * @param rejectReason ghi khi {@code to = rejected}, null thì giữ nguyên
     * @param cancelReason ghi khi {@code to = cancelled}, null thì giữ nguyên
     * @return false nếu có người đổi trước
     */
    public boolean changeStatus(UUID id, ClaimStatus from, ClaimStatus to, String rejectReason, String cancelReason,
            Instant now) {
        return jdbc.update("""
                update refound.claims set status = ?, updated_at = ?,
                  reject_reason = coalesce(?, reject_reason), cancel_reason = coalesce(?, cancel_reason)
                where id = ? and status = ?
                """, to.db(), utc(now), rejectReason, cancelReason, id, from.db()) == 1;
    }

    /**
     * C4b, C6: mọi claim {@code submitted} của tin → {@code rejected} kèm lý do; trả các claim vừa đổi để báo người
     * gửi.
     */
    public List<Claim> rejectSubmitted(UUID foundItemId, String reason, Instant now) {
        return jdbc.query("""
                update refound.claims set status = 'rejected', reject_reason = ?, updated_at = ?
                where found_item_id = ? and status = 'submitted'
                returning\s""" + COLUMNS, ClaimRepository::map, reason, utc(now), foundItemId);
    }

    /** C4b khi tin hết hạn: mọi claim {@code submitted} của tin → {@code cancelled} kèm lý do. */
    public List<Claim> cancelSubmitted(UUID foundItemId, String reason, Instant now) {
        return jdbc.query("""
                update refound.claims set status = 'cancelled', cancel_reason = ?, updated_at = ?
                where found_item_id = ? and status = 'submitted'
                returning\s""" + COLUMNS, ClaimRepository::map, reason, utc(now), foundItemId);
    }

    /** Xóa tài khoản: mọi claim {@code submitted} người này gửi → {@code cancelled} như tự rút (C4). */
    public List<Claim> cancelSubmittedByClaimant(UUID claimantId, String reason, Instant now) {
        return jdbc.query("""
                update refound.claims set status = 'cancelled', cancel_reason = ?, updated_at = ?
                where claimant_id = ? and status = 'submitted'
                returning\s""" + COLUMNS, ClaimRepository::map, reason, utc(now), claimantId);
    }

    /** Xóa tài khoản: mọi claim {@code submitted} trên tin người này nhặt được → {@code rejected} như C4b. */
    public List<Claim> rejectSubmittedOfFinder(UUID finderId, String reason, Instant now) {
        return jdbc.query("""
                update refound.claims set status = 'rejected', reject_reason = ?, updated_at = ?
                where finder_id = ? and status = 'submitted'
                returning\s""" + COLUMNS, ClaimRepository::map, reason, utc(now), finderId);
    }

    /** Người này còn là một bên của claim {@code accepted} (bàn giao chưa xong). */
    public boolean hasAccepted(UUID userId) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "select exists (select 1 from refound.claims where status = 'accepted' and (claimant_id = ? or finder_id = ?))",
                Boolean.class, userId, userId));
    }

    /** Claim vừa tự hủy (C9) kèm trạng thái trước đó. */
    public record Expired(Claim claim, ClaimStatus before) {}

    /**
     * C9: claim {@code submitted}/{@code accepted} không có hành động từ trước {@code cutoff} (không đổi trạng thái,
     * không có tin nhắn) → {@code cancelled}.
     */
    public List<Expired> expireStale(Instant cutoff, Instant now) {
        return jdbc.query("""
                with stale as (
                  select id, status from refound.claims c
                  where c.status in ('submitted', 'accepted') and c.updated_at < ?
                    and not exists (select 1 from refound.chat_messages m
                                    where m.claim_id = c.id and m.created_at >= ?)
                  for update)
                update refound.claims c set status = 'cancelled', updated_at = ?,
                  cancel_reason = 'Tự hủy sau 7 ngày không có hoạt động.'
                from stale where c.id = stale.id
                returning c.id, c.found_item_id, c.lost_item_id, c.claimant_id, c.finder_id, c.status, c.answer,
                  c.reject_reason, c.cancel_reason, c.created_at, c.updated_at, stale.status as before
                """, (rs, i) -> new Expired(map(rs, i), ClaimStatus.fromDb(rs.getString("before"))),
                utc(cutoff), utc(cutoff), utc(now));
    }

    /** C2: dòng bàn giao rỗng, mã QR tạo sau (C5b, P1-06). */
    public void insertHandover(UUID claimId) {
        jdbc.update("insert into refound.handovers (claim_id) values (?) on conflict do nothing", claimId);
    }

    /** Mã QR đang lưu của claim: sha256 và hạn. */
    public record StoredCode(String hash, Instant expiresAt) {}

    /** C5b: ghi đè mã cũ, chỉ khi claim vẫn {@code accepted}. @return false nếu claim vừa đổi trạng thái */
    public boolean setHandoverCode(UUID claimId, String hash, Instant expiresAt) {
        return jdbc.update("""
                update refound.handovers h set code_hash = ?, code_expires_at = ?
                from refound.claims c
                where h.claim_id = ? and c.id = h.claim_id and c.status = 'accepted'
                """, hash, utc(expiresAt), claimId) == 1;
    }

    public Optional<StoredCode> handoverCode(UUID claimId) {
        return jdbc.query("""
                select code_hash, code_expires_at from refound.handovers
                where claim_id = ? and code_hash is not null
                """, (rs, i) -> new StoredCode(rs.getString("code_hash"),
                        rs.getObject("code_expires_at", OffsetDateTime.class).toInstant()), claimId)
                .stream().findFirst();
    }

    /** C6, C6b: ghi cách bàn giao, xóa mã để không quét lại được. */
    public void completeHandover(UUID claimId, String method, String note, Instant now) {
        jdbc.update("""
                update refound.handovers set method = ?, note = ?, completed_at = ?, code_hash = null,
                  code_expires_at = null
                where claim_id = ?
                """, method, note, utc(now), claimId);
    }

    /** C5, C7: mã QR đang có mất hiệu lực. */
    public void clearHandoverCode(UUID claimId) {
        jdbc.update("update refound.handovers set code_hash = null, code_expires_at = null where claim_id = ?",
                claimId);
    }

    /** C5 (đánh dấu vi phạm), C7: báo cáo theo claim cho admin; một người báo một claim một lần. */
    public void insertReport(UUID claimId, UUID reporterId, String reason) {
        jdbc.update("""
                insert into refound.reports (claim_id, reporter_id, reason) values (?, ?, ?)
                on conflict (claim_id, reporter_id) do nothing
                """, claimId, reporterId, reason);
    }

    /** C8: báo cáo đang mở của claim → {@code valid} / {@code invalid}. */
    public void closeReports(UUID claimId, String status) {
        jdbc.update("update refound.reports set status = ? where claim_id = ? and status = 'open'", status, claimId);
    }

    static Claim map(ResultSet rs, int row) throws SQLException {
        return new Claim(
                rs.getObject("id", UUID.class),
                rs.getObject("found_item_id", UUID.class),
                rs.getObject("lost_item_id", UUID.class),
                rs.getObject("claimant_id", UUID.class),
                rs.getObject("finder_id", UUID.class),
                ClaimStatus.fromDb(rs.getString("status")),
                rs.getString("answer"),
                rs.getString("reject_reason"),
                rs.getString("cancel_reason"),
                rs.getObject("created_at", OffsetDateTime.class).toInstant(),
                rs.getObject("updated_at", OffsetDateTime.class).toInstant());
    }
}
