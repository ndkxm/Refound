package com.refound.chat.application;

import com.refound.chat.application.ChatService.MessageDto;
import com.refound.chat.infrastructure.ChatRepository;
import com.refound.chat.infrastructure.ChatRepository.Message;
import com.refound.common.ApiException;
import com.refound.common.Viewer;
import com.refound.common.WsEventPublisher;
import com.refound.notification.application.NotificationService;
import com.refound.notification.domain.NotificationType;
import com.refound.tag.infrastructure.TagRepository;
import com.refound.tag.infrastructure.TagRepository.Participants;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Chat ẩn danh sau khi quét nhãn QR (P2-02): mỗi lượt quét là một cuộc trò chuyện giữa người quét và chủ nhãn, tin
 * đầu là lời nhắn lúc quét. Chỉ hai bên đọc/gửi được (người khác, kể cả admin → 404); mở đến khi chủ xóa nhãn.
 * Gửi qua REST, hai bên nhận sự kiện {@code message.created} có {@code scanId}, bên kia nhận một thông báo chat.
 */
@Service
public class TagChatService {

    private final ChatRepository messages;
    private final TagRepository tags;
    private final NotificationService notifications;
    private final WsEventPublisher ws;
    private final TransactionTemplate tx;
    private final Clock clock;

    public TagChatService(ChatRepository messages, TagRepository tags, NotificationService notifications,
            WsEventPublisher ws, TransactionTemplate tx, Clock clock) {
        this.messages = messages;
        this.tags = tags;
        this.notifications = notifications;
        this.ws = ws;
        this.tx = tx;
        this.clock = clock;
    }

    public List<MessageDto> list(Viewer me, long scanId, Long after, int limit) {
        participants(me, scanId);
        return messages.listScan(scanId, after, limit).stream().map(m -> ChatService.toDto(m, me)).toList();
    }

    public MessageDto send(Viewer me, long scanId, String body) {
        ChatService.validateBody(body);
        Participants p = participants(me, scanId);
        UUID other = me.is(p.ownerId()) ? p.scannerId() : p.ownerId();
        Message m = tx.execute(s -> {
            Message saved = messages.insertScan(scanId, me.id(), body, clock.instant())
                    .orElseThrow(TagChatService::notFound);
            notifications.notifyOnce(other, NotificationType.TAG_MESSAGE, scanId);
            Map<String, Object> event = Map.of("type", "message.created", "scanId", scanId,
                    "messageId", saved.id());
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    ws.send(p.ownerId(), event);
                    ws.send(p.scannerId(), event);
                }
            });
            return saved;
        });
        return ChatService.toDto(m, me);
    }

    /** Người ngoài và lượt quét đã xóa (nhãn bị xóa) trả 404 như nhau. */
    private Participants participants(Viewer me, long scanId) {
        return tags.participants(scanId).filter(p -> me.is(p.ownerId()) || me.is(p.scannerId()))
                .orElseThrow(TagChatService::notFound);
    }

    private static ApiException notFound() {
        return ApiException.notFound("Không tìm thấy cuộc trò chuyện. Có thể chủ đã gỡ nhãn này.");
    }
}
