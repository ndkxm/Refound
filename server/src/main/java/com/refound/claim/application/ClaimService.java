package com.refound.claim.application;

import static com.refound.common.Times.vn;

import com.refound.auth.application.AccountDeleting;
import com.refound.auth.application.ProfileService;
import com.refound.auth.application.UserPublicDto;
import com.refound.claim.application.ClaimDtos.ClaimDto;
import com.refound.claim.application.ClaimDtos.ClaimSummaryDto;
import com.refound.claim.application.ClaimDtos.HandoverCodeDto;
import com.refound.claim.application.ClaimDtos.QuestionDto;
import com.refound.claim.domain.AttemptPolicy;
import com.refound.claim.domain.Claim;
import com.refound.claim.domain.ClaimAccess;
import com.refound.claim.domain.ClaimAction;
import com.refound.claim.domain.ClaimStateMachine;
import com.refound.claim.domain.ClaimStatus;
import com.refound.claim.domain.HandoverCode;
import com.refound.claim.infrastructure.ClaimRepository;
import com.refound.claim.infrastructure.ClaimRepository.Role;
import com.refound.common.ApiException;
import com.refound.common.ApiException.FieldError;
import com.refound.common.Cursor;
import com.refound.common.Viewer;
import com.refound.common.WsEventPublisher;
import com.refound.item.application.ItemDtos.ItemOwnerDto;
import com.refound.item.application.ItemDtos.ItemSummaryDto;
import com.refound.item.application.ItemDtos.Page;
import com.refound.item.application.ItemQueryService;
import com.refound.item.application.ItemService;
import com.refound.item.application.ItemWithdrawn;
import com.refound.item.domain.Item;
import com.refound.item.domain.ItemAction;
import com.refound.item.domain.ItemStatus;
import com.refound.item.domain.ItemType;
import com.refound.moderation.application.ReputationService;
import com.refound.notification.application.NotificationService;
import com.refound.notification.domain.NotificationType;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Yêu cầu nhận đồ (05 §5.2): gửi (C1), chấp nhận (C2), từ chối (C3), rút (C4), hủy (C5), mã QR (C5b), bàn giao
 * (C6, C6b), tranh chấp (C7), xem. Mỗi hành động: kiểm quyền ({@link ClaimAccess}) → kiểm chuyển
 * ({@link ClaimStateMachine}) → một transaction {@code UPDATE ... WHERE status = :old} kèm đổi trạng thái tin.
 * Thông báo cho bên kia ghi trong cùng transaction (ADR-08).
 */
@Service
public class ClaimService {

    private final ClaimRepository claims;
    private final ItemQueryService itemQuery;
    private final ItemService itemService;
    private final ProfileService profiles;
    private final NotificationService notifications;
    private final ReputationService reputation;
    private final WsEventPublisher ws;
    private final TransactionTemplate tx;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public ClaimService(ClaimRepository claims, ItemQueryService itemQuery, ItemService itemService,
            ProfileService profiles, NotificationService notifications, ReputationService reputation,
            WsEventPublisher ws, TransactionTemplate tx, Clock clock) {
        this.ws = ws;
        this.claims = claims;
        this.itemQuery = itemQuery;
        this.itemService = itemService;
        this.profiles = profiles;
        this.notifications = notifications;
        this.reputation = reputation;
        this.tx = tx;
        this.clock = clock;
    }

    /** FR-CLAIM-01: câu hỏi kín cho người sắp gửi claim. Tác giả đọc cả đáp án ở {@code /items/{id}/secret}. */
    public QuestionDto question(Viewer me, UUID itemId) {
        Item item = itemQuery.find(itemId).orElseThrow(ClaimService::itemNotFound);
        ClaimAccess.requireCanSubmit(item.facts(), null, me);
        if (claims.blockedEitherWay(me.id(), item.authorId())) {
            throw itemNotFound(); // X26: như tin không tồn tại
        }
        return new QuestionDto(itemQuery.question(itemId).orElseThrow(ClaimService::itemNotFound));
    }

    /** C1. */
    public ClaimDto submit(Viewer me, UUID itemId, String answer, UUID lostItemId) {
        int n = answer == null ? 0 : answer.codePointCount(0, answer.length());
        if (n < 1 || n > 200) {
            throw ApiException.validation(List.of(new FieldError("answer", "Câu trả lời dài 1–200 ký tự")));
        }
        Item found = itemQuery.find(itemId).orElseThrow(ClaimService::itemNotFound);
        UUID lostAuthor = null;
        if (lostItemId != null) {
            Item lost = itemQuery.find(lostItemId)
                    .filter(i -> i.type() == ItemType.LOST && i.deletedAt() == null)
                    .orElseThrow(() -> ApiException.validation(
                            List.of(new FieldError("lostItemId", "Không tìm thấy tin mất này"))));
            lostAuthor = lost.authorId();
        }
        ClaimAccess.requireCanSubmit(found.facts(), lostAuthor, me);
        if (claims.blockedEitherWay(me.id(), found.authorId())) {
            throw itemNotFound(); // X26
        }
        int reputation = profiles.me(me.id()).reputation();
        if (!AttemptPolicy.canSubmit(reputation, claims.rejectedCount(itemId, me.id()))) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "ATTEMPT_LIMIT",
                    "Bạn đã trả lời sai quá số lần cho phép với tin này.");
        }

        Instant now = clock.instant();
        Claim claim = new Claim(UUID.randomUUID(), itemId, lostItemId, me.id(), found.authorId(),
                ClaimStatus.SUBMITTED, answer, null, null, now, now);
        try {
            tx.executeWithoutResult(s -> {
                if (!claims.insert(claim)) {
                    throw ApiException.invalidState("Tin này vừa ngừng nhận yêu cầu.");
                }
                itemService.touchActivity(itemId);
                notifications.notify(claim.finderId(), NotificationType.CLAIM_SUBMITTED, claim.id());
            });
        } catch (DuplicateKeyException e) {
            throw new ApiException(HttpStatus.CONFLICT, "CLAIM_ALREADY_OPEN",
                    "Bạn đã có một yêu cầu đang chờ với tin này.");
        }
        return view(me, load(claim.id()));
    }

    /** C2: tin → {@code claimed} (I3), tạo dòng bàn giao. Hai luồng cùng chấp nhận thì chỉ một thành công. */
    public ClaimDto accept(Viewer me, UUID id) {
        Claim c = load(id);
        ClaimAccess.requireFinder(c.parties(), me);
        ClaimStatus to = ClaimStateMachine.next(c.status(), ClaimAction.ACCEPT);
        try {
            tx.executeWithoutResult(s -> {
                change(c, to, null, null);
                itemService.applyClaimEvent(c.foundItemId(), ItemAction.CLAIM_ACCEPTED);
                claims.insertHandover(id);
                notifications.notify(c.claimantId(), NotificationType.CLAIM_ACCEPTED, id);
            });
        } catch (DuplicateKeyException e) {
            // unique index "mỗi tin một claim accepted": luồng kia vừa chấp nhận claim khác
            throw ApiException.invalidState("Bạn đã chấp nhận một yêu cầu khác cho tin này.");
        }
        return view(me, load(id));
    }

    /** C3: lần bị từ chối được đếm cho BR-05. */
    public ClaimDto reject(Viewer me, UUID id, String reason) {
        requireLength("reason", reason, 5, 200, "Lý do dài 5–200 ký tự");
        Claim c = load(id);
        ClaimAccess.requireFinder(c.parties(), me);
        ClaimStatus to = ClaimStateMachine.next(c.status(), ClaimAction.REJECT);
        tx.executeWithoutResult(s -> {
            change(c, to, reason, null);
            notifications.notify(c.claimantId(), NotificationType.CLAIM_REJECTED, id);
        });
        return view(me, load(id));
    }

    /** C4: người gửi rút khi chưa được trả lời; không đếm cho BR-05. */
    public ClaimDto withdraw(Viewer me, UUID id) {
        Claim c = load(id);
        ClaimAccess.requireClaimant(c.parties(), me);
        ClaimStatus to = ClaimStateMachine.next(c.status(), ClaimAction.WITHDRAW);
        tx.executeWithoutResult(s -> {
            change(c, to, null, null);
            notifications.notify(c.finderId(), NotificationType.CLAIM_WITHDRAWN, id);
        });
        return view(me, load(id));
    }

    /** C5: một bên hủy sau khi đã chấp nhận; tin về {@code open} (I4), mã QR mất hiệu lực. */
    public ClaimDto cancel(Viewer me, UUID id, String reason, boolean reportViolation) {
        requireLength("reason", reason, 1, 200, "Lý do dài 1–200 ký tự");
        Claim c = load(id);
        ClaimAccess.requireParticipant(c.parties(), me);
        ClaimStatus to = ClaimStateMachine.next(c.status(), ClaimAction.CANCEL);
        tx.executeWithoutResult(s -> {
            change(c, to, null, reason);
            release(c);
            if (reportViolation) {
                claims.insertReport(id, me.id(), reason);
            }
        });
        return view(me, load(id));
    }

    /** C9: claim không có hành động quá lâu thì tự hủy. */
    public static final Duration CLAIM_TTL = Duration.ofDays(7);

    /**
     * C9: hủy claim {@code submitted}/{@code accepted} không có hành động (đổi trạng thái, tin nhắn) trong
     * {@link #CLAIM_TTL}; claim đã chấp nhận thì tin về {@code open} (I4) và mã QR mất hiệu lực. Báo cả hai bên.
     *
     * @return số claim đã hủy
     */
    public int expireStale(Instant now) {
        Integer n = tx.execute(s -> {
            List<ClaimRepository.Expired> expired = claims.expireStale(now.minus(CLAIM_TTL), now);
            for (ClaimRepository.Expired e : expired) {
                Claim c = e.claim();
                if (e.before() == ClaimStatus.ACCEPTED) {
                    release(c);
                }
                announce(c, ClaimStatus.CANCELLED);
                notifications.notify(c.claimantId(), NotificationType.CLAIM_EXPIRED, c.id());
                notifications.notify(c.finderId(), NotificationType.CLAIM_EXPIRED, c.id());
            }
            return expired.size();
        });
        return n == null ? 0 : n;
    }

    /**
     * C8: admin xử lý tranh chấp → {@code cancelled}; bên vi phạm (một trong hai bên, hoặc không ai) −10 uy tín, báo
     * cáo theo claim → {@code valid} nếu có bên vi phạm, ngược lại {@code invalid}. Quyền admin kiểm ở
     * {@code SecurityConfig} ({@code /admin/**}) và ở đây.
     */
    public ClaimDto resolveDispute(Viewer admin, UUID id, UUID faultUserId) {
        if (!admin.admin()) {
            throw ApiException.forbidden("Chỉ quản trị viên xử lý tranh chấp.");
        }
        Claim c = load(id);
        if (faultUserId != null && !faultUserId.equals(c.claimantId()) && !faultUserId.equals(c.finderId())) {
            throw ApiException.validation(List.of(new FieldError("faultUserId", "Bên vi phạm phải là một bên của yêu cầu")));
        }
        ClaimStatus to = ClaimStateMachine.next(c.status(), ClaimAction.RESOLVE);
        tx.executeWithoutResult(s -> {
            change(c, to, null, "Quản trị viên đã xử lý tranh chấp.");
            if (faultUserId != null) {
                reputation.disputeFault(faultUserId, id);
            }
            claims.closeReports(id, faultUserId != null ? "valid" : "invalid");
        });
        return view(admin, load(id));
    }

    /** C7: báo "không phải chủ"; tin về {@code open}, tạo báo cáo cho admin, chat khóa ghi (P1-09). */
    public ClaimDto dispute(Viewer me, UUID id, String reason) {
        requireLength("reason", reason, 1, 500, "Lý do dài 1–500 ký tự");
        Claim c = load(id);
        ClaimAccess.requireParticipant(c.parties(), me);
        ClaimStatus to = ClaimStateMachine.next(c.status(), ClaimAction.DISPUTE);
        tx.executeWithoutResult(s -> {
            change(c, to, null, null);
            release(c);
            claims.insertReport(id, me.id(), reason);
        });
        return view(me, load(id));
    }

    /** C5b: mã mới thay mã cũ; mã gốc chỉ trả lần này, DB giữ sha256. */
    public HandoverCodeDto handoverCode(Viewer me, UUID id) {
        Claim c = load(id);
        ClaimAccess.requireFinder(c.parties(), me);
        ClaimStateMachine.next(c.status(), ClaimAction.GENERATE_CODE);
        HandoverCode.Issued code = HandoverCode.issue(random, clock);
        if (!claims.setHandoverCode(id, code.hash(), code.expiresAt())) {
            throw ApiException.invalidState("Yêu cầu vừa được thay đổi, vui lòng tải lại.");
        }
        return new HandoverCodeDto(code.code(), vn(code.expiresAt()));
    }

    /** C6: chủ quét QR của Finder. Mã sai, hết hạn hoặc đã bị thay → 409; Finder được +10 uy tín. */
    public ClaimDto handover(Viewer me, UUID id, String code) {
        Claim c = load(id);
        ClaimAccess.requireClaimant(c.parties(), me); // X13
        ClaimStatus to = ClaimStateMachine.next(c.status(), ClaimAction.SCAN_QR);
        boolean valid = claims.handoverCode(id)
                .filter(s -> HandoverCode.verify(code, s.hash(), s.expiresAt(), clock))
                .isPresent();
        if (!valid) {
            throw new ApiException(HttpStatus.CONFLICT, "HANDOVER_CODE_INVALID",
                    "Mã không đúng hoặc đã hết hạn. Nhờ người nhặt được tạo mã mới.");
        }
        tx.executeWithoutResult(s -> {
            complete(c, to, "qr", null);
            reputation.handoverByQr(c.finderId(), c.claimantId(), id);
        });
        return view(me, load(id));
    }

    /** C6b: Finder tự xác nhận đã trả (chủ không quét được); không cộng uy tín để không tự cày điểm. */
    public ClaimDto manualComplete(Viewer me, UUID id, String reason) {
        requireLength("reason", reason, 10, 200, "Lý do dài 10–200 ký tự");
        Claim c = load(id);
        ClaimAccess.requireFinder(c.parties(), me);
        ClaimStatus to = ClaimStateMachine.next(c.status(), ClaimAction.MANUAL_COMPLETE);
        tx.executeWithoutResult(s -> complete(c, to, "manual", reason));
        return view(me, load(id));
    }

    /**
     * C4b: tin bị đóng hoặc xóa → claim {@code submitted} bị từ chối. Chạy đồng bộ trong transaction của
     * {@code ItemService}, lỗi ở đây thì tin cũng không đổi.
     */
    @EventListener
    public void onItemWithdrawn(ItemWithdrawn e) {
        if (e.reason() == ItemWithdrawn.Reason.EXPIRED) { // C4b khi tin hết hạn (I8): cancelled
            for (Claim c : claims.cancelSubmitted(e.itemId(), "Tin đã hết hạn.", clock.instant())) {
                announce(c, ClaimStatus.CANCELLED);
                notifications.notify(c.claimantId(), NotificationType.CLAIM_EXPIRED, c.id());
            }
            return;
        }
        String reason = switch (e.reason()) {
            case CLOSED -> "Người đăng đã đóng tin này.";
            case DELETED -> "Người đăng đã xóa tin này.";
            case REMOVED -> "Tin đã bị quản trị viên gỡ.";
            case EXPIRED -> throw new IllegalStateException();
        };
        for (Claim c : claims.rejectSubmitted(e.itemId(), reason, clock.instant())) {
            announce(c, ClaimStatus.REJECTED);
            notifications.notify(c.claimantId(), NotificationType.CLAIM_REJECTED, c.id());
        }
    }

    /**
     * FR-AUTH-04: chạy trong transaction xóa tài khoản, trước khi xóa mềm tin. Claim chờ của người này bị đóng để
     * không ai chấp nhận được claim của người đã đi. Còn claim {@code accepted} thì 409: xóa mềm tin {@code claimed}
     * làm bên kia không hủy hay hoàn tất được nữa. Đóng trước, kiểm sau: lần chấp nhận chạy song song hoặc thua
     * (claim đã bị đóng) hoặc đã commit và bị thấy ở bước kiểm.
     */
    @EventListener
    public void onAccountDeleting(AccountDeleting e) {
        Instant now = clock.instant();
        for (Claim c : claims.cancelSubmittedByClaimant(e.userId(), "Người gửi đã xóa tài khoản.", now)) {
            announce(c, ClaimStatus.CANCELLED);
            notifications.notify(c.finderId(), NotificationType.CLAIM_WITHDRAWN, c.id());
        }
        for (Claim c : claims.rejectSubmittedOfFinder(e.userId(), "Người đăng đã xóa tài khoản.", now)) {
            announce(c, ClaimStatus.REJECTED);
            notifications.notify(c.claimantId(), NotificationType.CLAIM_REJECTED, c.id());
        }
        if (claims.hasAccepted(e.userId())) {
            throw ApiException.invalidState(
                    "Bạn đang có một bàn giao chưa xong. Hoàn tất hoặc hủy nó trước khi xóa tài khoản.");
        }
    }

    /** Cho chat (P1-09): claim mà {@code me} là một bên; người ngoài, kể cả admin → 404 (X14). */
    public Claim forParticipant(Viewer me, UUID id) {
        Claim c = load(id);
        ClaimAccess.requireParticipant(c.parties(), me);
        return c;
    }

    public ClaimDto detail(Viewer me, UUID id) {
        Claim c = load(id);
        ClaimAccess.requireView(c.parties(), me);
        return view(me, c);
    }

    public Page<ClaimSummaryDto> mine(Viewer me, Role role, ClaimStatus status, String cursor, int limit) {
        List<Claim> rows = claims.listMine(me.id(), role, status, Cursor.decode(cursor), limit + 1);
        List<Claim> page = rows.subList(0, Math.min(limit, rows.size()));
        String next = rows.size() > limit ? new Cursor(page.getLast().updatedAt(), page.getLast().id()).encode() : null;
        Map<UUID, ItemSummaryDto> items = itemQuery.summaries(page.stream().map(Claim::foundItemId).distinct().toList());
        return new Page<>(page.stream()
                .map(c -> new ClaimSummaryDto(c.id(), c.status().db(), role(c, me), items.get(c.foundItemId()),
                        vn(c.createdAt()), vn(c.updatedAt())))
                .toList(), next);
    }

    // --- trong transaction ---

    private void change(Claim c, ClaimStatus to, String rejectReason, String cancelReason) {
        if (!claims.changeStatus(c.id(), c.status(), to, rejectReason, cancelReason, clock.instant())) {
            throw ApiException.invalidState("Yêu cầu vừa được thay đổi, vui lòng tải lại.");
        }
        announce(c, to);
    }

    /** Sự kiện {@code claim.updated} cho cả hai bên sau commit (06 §6.3); rollback thì không gửi. */
    private void announce(Claim c, ClaimStatus to) {
        Map<String, String> event = Map.of("type", "claim.updated", "claimId", c.id().toString(), "status", to.db());
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                ws.send(c.claimantId(), event);
                ws.send(c.finderId(), event);
            }
        });
    }

    /**
     * C6, C6b: claim xong, tin → {@code returned} (I5) cùng tin mất gắn kèm nếu còn mở, các claim chờ khác của tin bị
     * từ chối, báo hai bên.
     */
    private void complete(Claim c, ClaimStatus to, String method, String note) {
        change(c, to, null, null);
        Instant now = clock.instant();
        claims.completeHandover(c.id(), method, note, now);
        itemService.applyClaimEvent(c.foundItemId(), ItemAction.HANDOVER_DONE);
        if (c.lostItemId() != null) {
            itemQuery.find(c.lostItemId())
                    .filter(lost -> lost.status() == ItemStatus.OPEN && lost.deletedAt() == null)
                    .ifPresent(lost -> itemService.applyClaimEvent(lost.id(), ItemAction.HANDOVER_DONE));
        }
        for (Claim other : claims.rejectSubmitted(c.foundItemId(), "Món đồ đã được trả cho người khác.", now)) {
            announce(other, ClaimStatus.REJECTED);
            notifications.notify(other.claimantId(), NotificationType.CLAIM_REJECTED, other.id());
        }
        notifications.notify(c.claimantId(), NotificationType.HANDOVER_DONE, c.id());
        notifications.notify(c.finderId(), NotificationType.HANDOVER_DONE, c.id());
    }

    /**
     * I4 và hủy mã QR, dùng chung cho C5, C7, C9. Tin đã bị xóa mềm (tài khoản người nhặt bị xóa trước bản sửa chặn
     * việc này) thì không còn gì để mở lại: bỏ qua thay vì 409, nếu không claim kẹt mãi và job C9 rollback cả lô.
     */
    private void release(Claim c) {
        boolean live = itemQuery.find(c.foundItemId()).filter(i -> i.deletedAt() == null).isPresent();
        if (live) {
            itemService.applyClaimEvent(c.foundItemId(), ItemAction.CLAIM_RELEASED);
        }
        claims.clearHandoverCode(c.id());
    }

    // --- đọc ---

    private ClaimDto view(Viewer me, Claim c) {
        Item item = itemQuery.find(c.foundItemId()).orElseThrow(ClaimService::itemNotFound);
        String role = role(c, me);
        boolean party = role != null;
        boolean handover = c.status() == ClaimStatus.ACCEPTED || c.status() == ClaimStatus.COMPLETED;
        ItemOwnerDto full = party && handover ? itemQuery.fullView(item) : null;
        UUID other = me.is(c.claimantId()) ? c.finderId() : c.claimantId();
        UserPublicDto otherParty = profiles.publicProfile(other);
        ItemSummaryDto summary = itemQuery.summaries(List.of(item.id())).get(item.id());
        return new ClaimDto(c.id(), c.status().db(), role, summary, c.lostItemId(),
                party ? itemQuery.question(item.id()).orElse(null) : null, party ? c.answer() : null,
                c.rejectReason(), c.cancelReason(), otherParty,
                full == null ? null : full.exactLocation(), full == null ? null : full.images(),
                vn(c.createdAt()), vn(c.updatedAt()));
    }

    private static String role(Claim c, Viewer me) {
        return me.is(c.claimantId()) ? "claimant" : me.is(c.finderId()) ? "finder" : null;
    }

    private Claim load(UUID id) {
        return claims.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu nhận."));
    }

    private static void requireLength(String field, String value, int min, int max, String message) {
        int n = value == null ? 0 : value.codePointCount(0, value.length());
        if (n < min || n > max) {
            throw ApiException.validation(List.of(new FieldError(field, message)));
        }
    }

    private static ApiException itemNotFound() {
        return ApiException.notFound("Không tìm thấy tin.");
    }
}
