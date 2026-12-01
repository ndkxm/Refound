package com.refound.matching.presentation;

import com.refound.common.CurrentUser;
import com.refound.matching.application.MatchService;
import com.refound.matching.application.MatchService.MatchDto;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Món có thể khớp của một tin (06 §6.2, FR-MATCH-03). Quyền kiểm ở {@link MatchService} (X7). */
@RestController
public class MatchController {

    private final MatchService service;

    public MatchController(MatchService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/items/{id}/matches")
    public List<MatchDto> matches(JwtAuthenticationToken auth, @PathVariable UUID id) {
        return service.list(CurrentUser.viewer(auth), id);
    }

    @PostMapping("/api/v1/matches/{id}/dismiss")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void dismiss(JwtAuthenticationToken auth, @PathVariable UUID id) {
        service.dismiss(CurrentUser.viewer(auth), id);
    }
}
