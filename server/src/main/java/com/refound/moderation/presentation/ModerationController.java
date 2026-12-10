package com.refound.moderation.presentation;

import com.refound.auth.application.UserPublicDto;
import com.refound.claim.application.ClaimDtos.ClaimDto;
import com.refound.claim.application.ClaimService;
import com.refound.common.CurrentUser;
import com.refound.item.domain.ItemRules;
import com.refound.moderation.application.ModerationService;
import com.refound.moderation.application.ModerationService.ReportDto;
import com.refound.moderation.application.ModerationService.ReputationEventDto;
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

/**
 * Báo cáo, lịch sử uy tín và các thao tác quản trị (06 §6.2 "Quản trị"). Mọi đường {@code /admin/**} cần role ADMIN
 * ({@code SecurityConfig}, X18).
 */
@RestController
public class ModerationController {

    private final ModerationService service;
    private final ClaimService claims;

    public ModerationController(ModerationService service, ClaimService claims) {
        this.service = service;
        this.claims = claims;
    }

    @PostMapping("/api/v1/items/{id}/reports")
    @ResponseStatus(HttpStatus.CREATED)
    public void report(JwtAuthenticationToken auth, @PathVariable UUID id, @RequestBody ReasonRequest req) {
        service.reportItem(CurrentUser.viewer(auth), id, ItemRules.clean(req.reason()));
    }

    @GetMapping("/api/v1/reputation-events")
    public List<ReputationEventDto> reputation(JwtAuthenticationToken auth,
            @RequestParam(required = false) UUID userId) {
        return service.reputationEvents(CurrentUser.viewer(auth), userId);
    }

    @GetMapping("/api/v1/admin/reports")
    public List<ReportDto> reports(@RequestParam(defaultValue = "open") String status) {
        return service.listReports(status);
    }

    @PostMapping("/api/v1/admin/items/{id}/restore")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void restore(@PathVariable UUID id) {
        service.restore(id);
    }

    @PostMapping("/api/v1/admin/items/{id}/remove")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID id) {
        service.remove(id);
    }

    @PostMapping("/api/v1/admin/claims/{id}/resolve")
    public ClaimDto resolve(JwtAuthenticationToken auth, @PathVariable UUID id, @RequestBody ResolveRequest req) {
        return claims.resolveDispute(CurrentUser.viewer(auth), id, req.faultUserId());
    }

    @PostMapping("/api/v1/admin/claims/{id}/dismiss")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void dismissClaim(@PathVariable UUID id) {
        service.dismissClaimReports(id);
    }

    @GetMapping("/api/v1/admin/users/locked")
    public List<UserPublicDto> lockedUsers() {
        return service.lockedUsers();
    }

    @PostMapping("/api/v1/admin/users/{id}/lock")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void lock(@PathVariable UUID id) {
        service.setLocked(id, true);
    }

    @PostMapping("/api/v1/admin/users/{id}/unlock")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unlock(@PathVariable UUID id) {
        service.setLocked(id, false);
    }

    record ReasonRequest(String reason) {}

    record ResolveRequest(UUID faultUserId) {}
}
