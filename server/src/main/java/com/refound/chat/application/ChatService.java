package com.refound.chat.application;

import static com.refound.common.Times.vn;

import com.refound.chat.infrastructure.ChatRepository;
import com.refound.chat.infrastructure.ChatRepository.Message;
import com.refound.claim.application.ClaimService;
import com.refound.claim.domain.Claim;
import com.refound.claim.domain.ClaimAccess;
import com.refound.common.ApiException;
import com.refound.common.ApiException.FieldError;
import com.refound.common.Viewer;
import com.refound.common.WsEventPublisher;
import com.refound.item.application.ItemService;
import com.refound.notification.application.NotificationService;
import com.refound.notification.domain.NotificationType;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Chat ẩn danh giữa hai bên của claim (FR-CLAIM-03, 03 §3.2 dòng ChatMessage): chỉ hai bên, gửi khi claim
 * {@code accepted}, đọc lại được sau khi claim kết thúc. Gửi qua REST; hai bên nhận sự kiện {@code message.created}
 * (ADR-07), bên kia nhận một thông báo chat nếu chưa có thông báo chat chưa đọc cho claim này.
 */
@Service
public class ChatService {

    public static final int MAX_BODY = 1000;

    public record MessageDto(long id, boolean mine, String body, OffsetDateTime createdAt) {}

    private final ChatRepository messages;
    private final ClaimService claims;
    private final ItemService items;
    private final NotificationService notifications;
    private final WsEventPublisher ws;
    private final TransactionTemplate tx;
    private final Clock clock;

    public ChatService(ChatRepository messages, ClaimService claims, ItemService items,
            NotificationService notifications, WsEventPublisher ws, TransactionTemplate tx, Clock clock) {
        this.items = items;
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
        return messages.list(claimId, after, limit).stream().map(m -> toDto(m, me)).toList();
    }

    /** X15: claim không {@code accepted} → 409. */
    public MessageDto send(Viewer me, UUID claimId, String body) {
        validateBody(body);
        Claim c = claims.forParticipant(me, claimId);
        if (!ClaimAccess.canWriteChat(c.status())) {
            throw chatClosed();
        }
        UUID other = me.is(c.claimantId()) ? c.finderId() : c.claimantId();
        Message m = tx.execute(s -> {
            Message saved = messages.insert(claimId, me.id(), body, clock.instant())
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
        return toDto(m, me);
    }

    static void validateBody(String body) {
        int n = body == null ? 0 : body.codePointCount(0, body.length());
        if (n < 1 || n > MAX_BODY) {
            throw ApiException.validation(List.of(new FieldError("body", "Tin nhắn dài 1–" + MAX_BODY + " ký tự")));
        }
    }

    static MessageDto toDto(Message m, Viewer me) {
        return new MessageDto(m.id(), me.is(m.senderId()), m.body(), vn(m.createdAt()));
    }

    private static ApiException chatClosed() {
        return ApiException.invalidState("Chỉ nhắn tin được khi yêu cầu đang được chấp nhận.");
    }
}
