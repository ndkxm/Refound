package com.refound.chat.presentation;

import com.refound.chat.application.ChatListService;
import com.refound.chat.application.ChatListService.ChatSummaryDto;
import com.refound.chat.application.ChatService;
import com.refound.chat.application.ChatService.MessageDto;
import com.refound.chat.application.TagChatService;
import com.refound.common.ApiException;
import com.refound.common.ApiException.FieldError;
import com.refound.common.CurrentUser;
import com.refound.common.LatLng;
import com.refound.item.domain.ItemRules;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Chat của claim (06 §6.2, FR-CLAIM-03) và của lượt quét nhãn QR (P2-02). Quyền kiểm ở {@link ChatService} (X14,
 * X15) và {@link TagChatService}. Tin chữ {@code {body}}, tin vị trí {@code {location: {lat, lng}}}; tin ảnh gửi
 * multipart phần {@code image} (JPEG ≤ 1 MB) tới {@code .../messages/image}. {@code /chats} là danh sách của tab Chat.
 */
@RestController
public class ChatController {

    static final int DEFAULT_LIMIT = 50;
    static final int MAX_LIMIT = 100;

    private final ChatService service;
    private final TagChatService tagChat;
    private final ChatListService chats;

    public ChatController(ChatService service, TagChatService tagChat, ChatListService chats) {
        this.service = service;
        this.tagChat = tagChat;
        this.chats = chats;
    }

    @GetMapping("/api/v1/chats")
    public List<ChatSummaryDto> chats(JwtAuthenticationToken auth) {
        return chats.list(CurrentUser.viewer(auth));
    }

    @PostMapping("/api/v1/chats/{kind}/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(JwtAuthenticationToken auth, @PathVariable String kind, @PathVariable String id) {
        chats.markRead(CurrentUser.viewer(auth), kind, id);
    }

    @GetMapping("/api/v1/claims/{id}/messages")
    public List<MessageDto> list(JwtAuthenticationToken auth, @PathVariable UUID id,
            @RequestParam(required = false) Long after, @RequestParam(required = false) Integer limit) {
        return service.list(CurrentUser.viewer(auth), id, after, limit(limit));
    }

    @PostMapping("/api/v1/claims/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageDto send(JwtAuthenticationToken auth, @PathVariable UUID id, @RequestBody MessageRequest req) {
        return service.send(CurrentUser.viewer(auth), id, ItemRules.clean(req.body()), req.location());
    }

    @PostMapping(path = "/api/v1/claims/{id}/messages/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public MessageDto sendImage(JwtAuthenticationToken auth, @PathVariable UUID id,
            @RequestPart("image") MultipartFile image) throws IOException {
        return service.sendImage(CurrentUser.viewer(auth), id, image.getBytes());
    }

    @GetMapping("/api/v1/tags/scans/{id}/messages")
    public List<MessageDto> listScan(JwtAuthenticationToken auth, @PathVariable long id,
            @RequestParam(required = false) Long after, @RequestParam(required = false) Integer limit) {
        return tagChat.list(CurrentUser.viewer(auth), id, after, limit(limit));
    }

    @PostMapping("/api/v1/tags/scans/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageDto sendScan(JwtAuthenticationToken auth, @PathVariable long id, @RequestBody MessageRequest req) {
        return tagChat.send(CurrentUser.viewer(auth), id, ItemRules.clean(req.body()), req.location());
    }

    @PostMapping(path = "/api/v1/tags/scans/{id}/messages/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public MessageDto sendScanImage(JwtAuthenticationToken auth, @PathVariable long id,
            @RequestPart("image") MultipartFile image) throws IOException {
        return tagChat.sendImage(CurrentUser.viewer(auth), id, image.getBytes());
    }

    private static int limit(Integer limit) {
        int n = limit == null ? DEFAULT_LIMIT : limit;
        if (n < 1 || n > MAX_LIMIT) {
            throw ApiException.validation(List.of(new FieldError("limit", "limit từ 1 đến " + MAX_LIMIT)));
        }
        return n;
    }

    record MessageRequest(String body, LatLng location) {}
}
