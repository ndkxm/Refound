package com.refound.tag.presentation;

import com.refound.common.CurrentUser;
import com.refound.common.LatLng;
import com.refound.item.domain.ItemRules;
import com.refound.tag.application.TagService;
import com.refound.tag.application.TagService.ScanResult;
import com.refound.tag.application.TagService.TagDetailDto;
import com.refound.tag.application.TagService.TagDto;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Nhãn QR (06 §6.2 P2, FR-TAG-01). Quyền kiểm ở {@link TagService}. */
@RestController
public class TagController {

    private final TagService service;

    public TagController(TagService service) {
        this.service = service;
    }

    @PostMapping("/api/v1/tags")
    @ResponseStatus(HttpStatus.CREATED)
    public TagDto create(JwtAuthenticationToken auth, @RequestBody CreateRequest req) {
        return service.create(CurrentUser.viewer(auth), ItemRules.clean(req.label()));
    }

    @GetMapping("/api/v1/tags")
    public List<TagDto> mine(JwtAuthenticationToken auth) {
        return service.mine(CurrentUser.viewer(auth));
    }

    @GetMapping("/api/v1/tags/{id}")
    public TagDetailDto detail(JwtAuthenticationToken auth, @PathVariable UUID id) {
        return service.detail(CurrentUser.viewer(auth), id);
    }

    @DeleteMapping("/api/v1/tags/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(JwtAuthenticationToken auth, @PathVariable UUID id) {
        service.delete(CurrentUser.viewer(auth), id);
    }

    @PostMapping("/api/v1/tags/scan")
    @ResponseStatus(HttpStatus.CREATED)
    public ScanResult scan(JwtAuthenticationToken auth, @RequestBody ScanRequest req) {
        return service.scan(CurrentUser.viewer(auth), req.code(), ItemRules.clean(req.message()),
                req.location() == null ? null : req.location().toPoint());
    }

    record CreateRequest(String label) {}

    record ScanRequest(String code, String message, LatLng location) {}
}
