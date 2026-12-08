package com.refound.notification.presentation;

import com.refound.common.ApiException;
import com.refound.common.ApiException.FieldError;
import com.refound.common.CurrentUser;
import com.refound.notification.application.NotificationService;
import com.refound.notification.application.NotificationService.NotificationPage;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Hộp thông báo và push token (06 §6.2, FR-NOTI-01, 02). Chỉ của chính người gọi (X16). */
@RestController
public class NotificationController {

    static final int DEFAULT_LIMIT = 20;
    static final int MAX_LIMIT = 50; // 06 §6.1

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/notifications")
    public NotificationPage list(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) String cursor,
            @RequestParam(required = false) Integer limit) {
        if (limit != null && (limit < 1 || limit > MAX_LIMIT)) {
            throw ApiException.validation(List.of(new FieldError("limit", "limit từ 1 đến " + MAX_LIMIT)));
        }
        return service.list(CurrentUser.id(jwt), cursor, limit == null ? DEFAULT_LIMIT : limit);
    }

    @PostMapping("/api/v1/notifications/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void read(@AuthenticationPrincipal Jwt jwt, @PathVariable long id) {
        service.markRead(CurrentUser.id(jwt), id);
    }

    @PostMapping("/api/v1/notifications/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void readAll(@AuthenticationPrincipal Jwt jwt) {
        service.markAllRead(CurrentUser.id(jwt));
    }

    @DeleteMapping("/api/v1/notifications")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAll(@AuthenticationPrincipal Jwt jwt) {
        service.deleteAll(CurrentUser.id(jwt));
    }

    @PutMapping("/api/v1/me/push-token")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void savePushToken(@AuthenticationPrincipal Jwt jwt, @RequestBody TokenRequest req) {
        service.savePushToken(CurrentUser.id(jwt), req.token());
    }

    /** Đăng xuất: gỡ token của máy này để máy không nhận push của tài khoản cũ. */
    @DeleteMapping("/api/v1/me/push-token")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePushToken(@AuthenticationPrincipal Jwt jwt, @RequestBody TokenRequest req) {
        service.deletePushToken(CurrentUser.id(jwt), req.token());
    }

    record TokenRequest(String token) {}
}
