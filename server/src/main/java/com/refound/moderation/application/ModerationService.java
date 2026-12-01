package com.refound.moderation.application;

import static com.refound.common.Times.vn;

import com.refound.common.ApiException;
import com.refound.common.ApiException.FieldError;
import com.refound.common.InvalidTransitionException;
import com.refound.common.Viewer;
import com.refound.item.application.ItemQueryService;
import com.refound.item.application.ItemService;
import com.refound.item.domain.Item;
import com.refound.item.domain.ItemAccess;
import com.refound.item.domain.ItemAction;
import com.refound.item.domain.ItemStatus;
import com.refound.moderation.infrastructure.ModerationRepository;
import com.refound.moderation.infrastructure.ModerationRepository.Report;
import com.refound.moderation.infrastructure.ReputationRepository;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Kiểm duyệt (FR-ITEM-06, BR-10, 05 I10–I12): người dùng báo cáo tin; đủ {@value #THRESHOLD} người khác nhau thì tin
 * tự ẩn ({@code under_review}); admin khôi phục hoặc gỡ, khóa / mở khóa tài khoản. Tranh chấp claim (C8) xử lý ở
 * {@code ClaimService.resolveDispute}. Quyền admin: {@code SecurityConfig} chặn {@code /admin/**} (X18).
 */
@Service
public class ModerationService {

    public static final int THRESHOLD = 3;

    public record ReportDto(
            UUID id, UUID itemId, String itemStatus, UUID authorId, UUID claimId, String claimStatus,
            UUID claimantId, UUID finderId, UUID reporterId, String reason, String status, OffsetDateTime createdAt) {}

    public record ReputationEventDto(long id, int delta, String reason, UUID claimId, OffsetDateTime createdAt) {}

    private final ModerationRepository reports;
    private final ReputationRepository reputationEvents;
    private final ReputationService reputation;
    private final ItemQueryService itemQuery;
    private final ItemService itemService;
    private final TransactionTemplate tx;

    public ModerationService(ModerationRepository reports, ReputationRepository reputationEvents,
            ReputationService reputation, ItemQueryService itemQuery, ItemService itemService,
            TransactionTemplate tx) {
        this.reports = reports;
        this.reputationEvents = reputationEvents;
        this.reputation = reputation;
        this.itemQuery = itemQuery;
        this.itemService = itemService;
        this.tx = tx;
    }

    /**
     * Báo cáo tin. Tin đang {@code claimed} vẫn ghi báo cáo nhưng không tự ẩn (05: không cắt ngang bàn giao).
     */
    public void reportItem(Viewer me, UUID itemId, String reason) {
        int n = reason == null ? 0 : reason.codePointCount(0, reason.length());
        if (n < 1 || n > 500) {
            throw ApiException.validation(List.of(new FieldError("reason", "Lý do dài 1–500 ký tự")));
        }
        Item item = itemQuery.find(itemId).orElseThrow(() -> ApiException.notFound("Không tìm thấy tin."));
        ItemAccess.requireView(item.facts(), me);
        if (me.is(item.authorId())) {
            throw ApiException.forbidden("Bạn không thể báo cáo tin của chính mình.");
        }
        try {
            tx.executeWithoutResult(s -> {
                reports.insertItemReport(itemId, me.id(), reason);
                if (item.status() == ItemStatus.OPEN && reports.openReporters(itemId, item.authorId()) >= THRESHOLD) {
                    try {
                        itemService.applyModeration(itemId, ItemAction.REPORT_THRESHOLD);
                    } catch (InvalidTransitionException e) {
                        // tin vừa rời open (được nhận, bị đóng): vẫn giữ báo cáo, không ẩn
                    }
                }
            });
        } catch (DuplicateKeyException e) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_REPORTED", "Bạn đã báo cáo tin này rồi.");
        }
    }

    public List<ReportDto> listReports(String status) {
        if (!List.of("open", "valid", "invalid").contains(status)) {
            throw ApiException.validation(List.of(new FieldError("status", "status là open, valid hoặc invalid")));
        }
        return reports.list(status, 200).stream().map(ModerationService::toDto).toList();
    }

    /** I11: tin trở lại {@code open}, báo cáo → {@code invalid}. */
    public void restore(UUID itemId) {
        tx.executeWithoutResult(s -> {
            requireChanged(itemService.applyModeration(itemId, ItemAction.RESTORE));
            reports.closeItemReports(itemId, "invalid");
        });
    }

    /** I12: tin → {@code closed}, báo cáo → {@code valid}, tác giả −10, claim chờ bị từ chối (C4b). */
    public void remove(UUID itemId) {
        Item item = itemQuery.find(itemId).orElseThrow(() -> ApiException.notFound("Không tìm thấy tin."));
        tx.executeWithoutResult(s -> {
            requireChanged(itemService.applyModeration(itemId, ItemAction.REMOVE));
            reports.closeItemReports(itemId, "valid");
            reputation.itemRemoved(item.authorId());
        });
    }

    /** FR-AUTH-03: tài khoản bị khóa thì JWT còn hạn cũng bị từ chối ngay (X19). */
    public void setLocked(UUID userId, boolean locked) {
        if (!reports.setUserStatus(userId, locked ? "active" : "locked", locked ? "locked" : "active")) {
            throw ApiException.invalidState(locked
                    ? "Không khóa được tài khoản này (không tồn tại, đã khóa hoặc là quản trị viên)."
                    : "Tài khoản này không bị khóa.");
        }
    }

    /** X22: chỉ xem lịch sử uy tín của chính mình; admin xem được của mọi người. */
    public List<ReputationEventDto> reputationEvents(Viewer me, UUID userId) {
        UUID target = userId == null ? me.id() : userId;
        if (!me.is(target) && !me.admin()) {
            throw ApiException.forbidden("Bạn chỉ xem được lịch sử uy tín của chính mình.");
        }
        return reputationEvents.list(target, 100).stream()
                .map(e -> new ReputationEventDto(e.id(), e.delta(), e.reason(), e.claimId(), vn(e.createdAt())))
                .toList();
    }

    private static void requireChanged(boolean changed) {
        if (!changed) {
            throw ApiException.invalidState("Tin vừa được thay đổi, vui lòng tải lại.");
        }
    }

    private static ReportDto toDto(Report r) {
        return new ReportDto(r.id(), r.itemId(), r.itemStatus(), r.authorId(), r.claimId(), r.claimStatus(),
                r.claimantId(), r.finderId(), r.reporterId(), r.reason(), r.status(), vn(r.createdAt()));
    }
}
