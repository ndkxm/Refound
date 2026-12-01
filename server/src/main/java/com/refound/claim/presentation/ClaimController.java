package com.refound.claim.presentation;

import com.refound.claim.application.ClaimDtos.ClaimDto;
import com.refound.claim.application.ClaimDtos.ClaimSummaryDto;
import com.refound.claim.application.ClaimDtos.HandoverCodeDto;
import com.refound.claim.application.ClaimDtos.QuestionDto;
import com.refound.claim.application.ClaimService;
import com.refound.claim.domain.ClaimStatus;
import com.refound.claim.infrastructure.ClaimRepository.Role;
import com.refound.common.ApiException;
import com.refound.common.ApiException.FieldError;
import com.refound.common.CurrentUser;
import com.refound.item.application.ItemDtos.Page;
import com.refound.item.domain.ItemRules;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Yêu cầu nhận đồ và bàn giao (06 §6.2, FR-CLAIM-01, 02, 04, 06). Quyền kiểm ở {@link ClaimService} bằng {@code ClaimAccess}. */
@RestController
public class ClaimController {

    static final int DEFAULT_LIMIT = 20;
    static final int MAX_LIMIT = 50; // 06 §6.1

    private final ClaimService service;

    public ClaimController(ClaimService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/items/{id}/question")
    public QuestionDto question(JwtAuthenticationToken auth, @PathVariable UUID id) {
        return service.question(CurrentUser.viewer(auth), id);
    }

    @PostMapping("/api/v1/items/{id}/claims")
    @ResponseStatus(HttpStatus.CREATED)
    public ClaimDto submit(JwtAuthenticationToken auth, @PathVariable UUID id, @RequestBody SubmitRequest req) {
        return service.submit(CurrentUser.viewer(auth), id, ItemRules.clean(req.answer()), req.lostItemId());
    }

    @GetMapping("/api/v1/claims")
    public Page<ClaimSummaryDto> mine(
            JwtAuthenticationToken auth,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String cursor,
            @RequestParam(required = false) Integer limit) {
        return service.mine(CurrentUser.viewer(auth), parseRole(role), parseStatus(status), cursor, pageSize(limit));
    }

    @GetMapping("/api/v1/claims/{id}")
    public ClaimDto detail(JwtAuthenticationToken auth, @PathVariable UUID id) {
        return service.detail(CurrentUser.viewer(auth), id);
    }

    @PostMapping("/api/v1/claims/{id}/accept")
    public ClaimDto accept(JwtAuthenticationToken auth, @PathVariable UUID id) {
        return service.accept(CurrentUser.viewer(auth), id);
    }

    @PostMapping("/api/v1/claims/{id}/reject")
    public ClaimDto reject(JwtAuthenticationToken auth, @PathVariable UUID id, @RequestBody ReasonRequest req) {
        return service.reject(CurrentUser.viewer(auth), id, ItemRules.clean(req.reason()));
    }

    @PostMapping("/api/v1/claims/{id}/withdraw")
    public ClaimDto withdraw(JwtAuthenticationToken auth, @PathVariable UUID id) {
        return service.withdraw(CurrentUser.viewer(auth), id);
    }

    @PostMapping("/api/v1/claims/{id}/cancel")
    public ClaimDto cancel(JwtAuthenticationToken auth, @PathVariable UUID id, @RequestBody CancelRequest req) {
        return service.cancel(CurrentUser.viewer(auth), id, ItemRules.clean(req.reason()),
                Boolean.TRUE.equals(req.reportViolation()));
    }

    @PostMapping("/api/v1/claims/{id}/dispute")
    public ClaimDto dispute(JwtAuthenticationToken auth, @PathVariable UUID id, @RequestBody ReasonRequest req) {
        return service.dispute(CurrentUser.viewer(auth), id, ItemRules.clean(req.reason()));
    }

    @PostMapping("/api/v1/claims/{id}/handover-code")
    public HandoverCodeDto handoverCode(JwtAuthenticationToken auth, @PathVariable UUID id) {
        return service.handoverCode(CurrentUser.viewer(auth), id);
    }

    @PostMapping("/api/v1/claims/{id}/handover")
    public ClaimDto handover(JwtAuthenticationToken auth, @PathVariable UUID id, @RequestBody CodeRequest req) {
        return service.handover(CurrentUser.viewer(auth), id, req.code());
    }

    @PostMapping("/api/v1/claims/{id}/manual-complete")
    public ClaimDto manualComplete(JwtAuthenticationToken auth, @PathVariable UUID id,
            @RequestBody ReasonRequest req) {
        return service.manualComplete(CurrentUser.viewer(auth), id, ItemRules.clean(req.reason()));
    }

    // --- đọc dữ liệu vào ---

    record SubmitRequest(String answer, UUID lostItemId) {}

    record CodeRequest(String code) {}

    record ReasonRequest(String reason) {}

    record CancelRequest(String reason, Boolean reportViolation) {}

    private static Role parseRole(String role) {
        if (role == null || role.isBlank()) {
            return null;
        }
        return switch (role) {
            case "claimant" -> Role.CLAIMANT;
            case "finder" -> Role.FINDER;
            default -> throw invalid("role", "role phải là claimant hoặc finder");
        };
    }

    private static ClaimStatus parseStatus(String status) {
        if (status == null || status.isBlank()) {
            return null;
        }
        try {
            return ClaimStatus.fromDb(status);
        } catch (IllegalArgumentException e) {
            throw invalid("status", "Trạng thái không hợp lệ");
        }
    }

    private static int pageSize(Integer limit) {
        if (limit == null) {
            return DEFAULT_LIMIT;
        }
        if (limit < 1 || limit > MAX_LIMIT) {
            throw invalid("limit", "limit từ 1 đến " + MAX_LIMIT);
        }
        return limit;
    }

    private static ApiException invalid(String field, String message) {
        return ApiException.validation(List.of(new FieldError(field, message)));
    }
}
