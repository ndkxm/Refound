package com.refound.auth.presentation;

import com.refound.auth.application.AccountDeletionService;
import com.refound.auth.application.MeDto;
import com.refound.auth.application.ProfileService;
import com.refound.common.CurrentUser;
import jakarta.validation.Valid;
import com.refound.auth.domain.NotificationPrefs;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.io.IOException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Hồ sơ của chính người gọi (FR-AUTH-02, 04). userId lấy từ JWT, không nhận từ body. */
@RestController
@RequestMapping("/api/v1/me")
public class MeController {

    private final ProfileService profiles;
    private final AccountDeletionService deletion;

    public MeController(ProfileService profiles, AccountDeletionService deletion) {
        this.profiles = profiles;
        this.deletion = deletion;
    }

    @GetMapping
    public MeDto me(@AuthenticationPrincipal Jwt jwt) {
        return profiles.me(CurrentUser.id(jwt));
    }

    @PatchMapping
    public MeDto update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody UpdateMeRequest req) {
        return profiles.rename(CurrentUser.id(jwt), req.displayName());
    }

    /** App đã resize về JPEG 512px (ADR-06); server chỉ kiểm định dạng và dung lượng. */
    @PutMapping(path = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public MeDto avatar(@AuthenticationPrincipal Jwt jwt, @RequestPart("file") MultipartFile file) throws IOException {
        return profiles.changeAvatar(CurrentUser.id(jwt), file.getBytes());
    }

    /** FR-NOTI-03: gửi đủ bốn ô, thiếu ô nào là 400 (không ngầm tắt loại người dùng chưa chọn). */
    @PutMapping("/notification-prefs")
    public MeDto notificationPrefs(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PrefsRequest req) {
        return profiles.changeNotificationPrefs(CurrentUser.id(jwt),
                new NotificationPrefs(req.match(), req.claim(), req.chat(), req.expiry()));
    }

    /** FR-AUTH-04: cần Firebase ID token vừa lấy lại để xác nhận chính chủ (06 §6.2). */
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody DeleteMeRequest req) {
        deletion.delete(CurrentUser.id(jwt), req.idToken());
    }

    public record UpdateMeRequest(@Size(min = 2, max = 40, message = "Tên hiển thị dài 2–40 ký tự") String displayName) {

        public UpdateMeRequest {
            displayName = displayName == null ? null : displayName.strip();
        }
    }

    public record PrefsRequest(
            @NotNull(message = "Thiếu ô match") Boolean match,
            @NotNull(message = "Thiếu ô claim") Boolean claim,
            @NotNull(message = "Thiếu ô chat") Boolean chat,
            @NotNull(message = "Thiếu ô expiry") Boolean expiry) {}

    public record DeleteMeRequest(@NotBlank(message = "Thiếu xác nhận tài khoản Google") String idToken) {}
}
