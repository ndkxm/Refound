package com.refound.chat.application;

import static com.refound.common.Times.vn;

import com.refound.chat.infrastructure.ChatRepository;
import com.refound.chat.infrastructure.ChatRepository.Content;
import com.refound.chat.infrastructure.ChatRepository.Message;
import com.refound.claim.application.ClaimService;
import com.refound.claim.domain.Claim;
import com.refound.claim.domain.ClaimAccess;
import com.refound.common.ApiException;
import com.refound.common.ApiException.FieldError;
import com.refound.common.GeoPoint;
import com.refound.common.Jpeg;
import com.refound.common.LatLng;
import com.refound.common.Viewer;
import com.refound.common.WsEventPublisher;
import com.refound.common.storage.StorageClient;
import com.refound.item.application.ItemService;
import com.refound.notification.application.NotificationService;
import com.refound.notification.domain.NotificationType;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Chat ẩn danh giữa hai bên của claim (FR-CLAIM-03, 03 §3.2 dòng ChatMessage): chỉ hai bên, gửi khi claim
 * {@code accepted}, đọc lại được sau khi claim kết thúc. Gửi qua REST; hai bên nhận sự kiện {@code message.created}
 * (ADR-07), bên kia nhận một thông báo chat nếu chưa có thông báo chat chưa đọc cho claim này. Mỗi tin là chữ, một ảnh
 * JPEG hoặc một vị trí.
 */
@Service
public class ChatService {

    public static final int MAX_BODY = 1000;
    static final int MAX_IMAGE_BYTES = 1024 * 1024; // ADR-06, như ảnh tin
    private static final Duration URL_TTL = Duration.ofHours(1); // ADR-06

    /** Đúng một trong {@code body}, {@code imageUrl}, {@code location} khác null. */
    public record MessageDto(long id, boolean mine, String body, String imageUrl, GeoPoint location,
            OffsetDateTime createdAt) {}

    private final ChatRepository messages;
    private final ClaimService claims;
    private final ItemService items;
    private final NotificationService notifications;
    private final WsEventPublisher ws;
    private final StorageClient storage;
    private final TransactionTemplate tx;
    private final Clock clock;

    public ChatService(ChatRepository messages, ClaimService claims, ItemService items,
            NotificationService notifications, WsEventPublisher ws, StorageClient storage, TransactionTemplate tx,
            Clock clock) {
        this.items = items;
        this.storage = storage;
        this.messages = messages;
        this.claims = claims;
        this.notifications = notifications;
        this.ws = ws;
        this.tx = tx;
        this.clock = clock;
    }

    /** X14: người ngoài → 404. Claim chưa từng được chấp nhận thì chưa có chat → danh sách rỗng. */
    public List<MessageDto> list(Viewer me, UUID claimId, Long after, int limit) {
        Claim c = claims.forParticipant(me, claimId);
        if (!ClaimAccess.canReadChat(c.status())) {
            return List.of();
        }
        return toDtos(messages.list(claimId, after, limit), me, storage);
    }

    /** Tin chữ, hoặc tin vị trí khi có {@code location}. X15: claim không {@code accepted} → 409. */
    public MessageDto send(Viewer me, UUID claimId, String body, LatLng location) {
        Content content = content(body, location);
        return save(me, writable(me, claimId), content);
    }

    /** Tin ảnh: kiểm quyền trước rồi mới tải ảnh lên. */
    public MessageDto sendImage(Viewer me, UUID claimId, byte[] jpeg) {
        validateImage(jpeg);
        Claim c = writable(me, claimId);
        return saveImage(storage, upload(storage, "claims/" + claimId, jpeg),
                path -> save(me, c, new Content(null, path, null)));
    }

    private Claim writable(Viewer me, UUID claimId) {
        Claim c = claims.forParticipant(me, claimId);
        if (!ClaimAccess.canWriteChat(c.status())) {
            throw chatClosed();
        }
        return c;
    }

    private MessageDto save(Viewer me, Claim c, Content content) {
        UUID claimId = c.id();
        UUID other = me.is(c.claimantId()) ? c.finderId() : c.claimantId();
        Message m = tx.execute(s -> {
            Message saved = messages.insert(claimId, me.id(), content, clock.instant())
                    .orElseThrow(ChatService::chatClosed);
            items.touchActivity(c.foundItemId()); // 05 §5.1: tin nhắn là hoạt động, claim hủy thì tin không hết hạn ngay
            notifications.notifyOnce(other, NotificationType.CHAT_MESSAGE, claimId);
            Map<String, Object> event = Map.of("type", "message.created", "claimId", claimId.toString(),
                    "messageId", saved.id());
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    ws.send(c.claimantId(), event);
                    ws.send(c.finderId(), event);
                }
            });
            return saved;
        });
        return toDtos(List.of(m), me, storage).get(0);
    }

    /** Tin vị trí khi có {@code location} (không kèm chữ), ngược lại là tin chữ. */
    static Content content(String body, LatLng location) {
        if (location == null) {
            validateBody(body);
            return new Content(body, null, null);
        }
        GeoPoint at = location.toPoint();
        if (body != null || at == null || !at.isValid()) {
            throw ApiException.validation(
                    List.of(new FieldError("location", "Vị trí cần lat, lng hợp lệ và không kèm chữ")));
        }
        return new Content(null, null, at);
    }

    /** JPEG thật (byte đầu), ≤ 1 MB như ảnh tin; Tomcat đã chặn > 1 MB trước ({@code max-file-size}). */
    static void validateImage(byte[] jpeg) {
        if (jpeg != null && jpeg.length > MAX_IMAGE_BYTES) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "PAYLOAD_TOO_LARGE", "Ảnh quá lớn (tối đa 1 MB).");
        }
        if (!Jpeg.isJpeg(jpeg)) {
            throw ApiException.validation(List.of(new FieldError("image", "Ảnh phải là JPEG")));
        }
        if (Jpeg.tooLarge(jpeg)) { // người kia giải nén ảnh này trên điện thoại
            throw ApiException.validation(List.of(new FieldError("image", "Ảnh tối đa " + Jpeg.MAX_SIDE + " px mỗi cạnh")));
        }
    }

    /** Tải ảnh lên {@code chat/<folder>/<uuid>.jpg}, trả đường dẫn để lưu vào tin. */
    static String upload(StorageClient storage, String folder, byte[] jpeg) {
        String path = "chat/" + folder + "/" + UUID.randomUUID() + ".jpg";
        storage.upload(path, jpeg, "image/jpeg");
        return path;
    }

    /** Ghi tin ảnh; ghi lỗi (claim vừa đóng, nhãn vừa xóa, CSDL lỗi) thì xóa ảnh vừa tải để không sót file. */
    static MessageDto saveImage(StorageClient storage, String path, Function<String, MessageDto> save) {
        try {
            return save.apply(path);
        } catch (RuntimeException e) {
            storage.delete(List.of(path));
            throw e;
        }
    }

    static void validateBody(String body) {
        int n = body == null ? 0 : body.codePointCount(0, body.length());
        if (n < 1 || n > MAX_BODY) {
            throw ApiException.validation(List.of(new FieldError("body", "Tin nhắn dài 1–" + MAX_BODY + " ký tự")));
        }
    }

    /** Ký URL mọi ảnh trong một lần gọi Storage (U12). */
    static List<MessageDto> toDtos(List<Message> ms, Viewer me, StorageClient storage) {
        List<String> paths = ms.stream().map(m -> m.content().imagePath()).filter(Objects::nonNull).toList();
        Map<String, String> urls = paths.isEmpty() ? Map.of() : storage.signedUrls(paths, URL_TTL);
        return ms.stream().map(m -> {
            Content c = m.content();
            String url = c.imagePath() == null ? null : urls.get(c.imagePath());
            return new MessageDto(m.id(), me.is(m.senderId()), c.body(), url, c.location(), vn(m.createdAt()));
        }).toList();
    }

    private static ApiException chatClosed() {
        return ApiException.invalidState("Chỉ nhắn tin được khi yêu cầu đang được chấp nhận.");
    }
}
