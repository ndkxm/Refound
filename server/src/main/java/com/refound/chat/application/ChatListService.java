package com.refound.chat.application;

import static com.refound.common.Times.vn;

import com.refound.chat.infrastructure.ChatRepository;
import com.refound.common.ApiException;
import com.refound.common.Viewer;
import com.refound.notification.application.NotificationService;
import com.refound.notification.domain.NotificationType;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * Tab Chat: mọi cuộc trò chuyện của một người, gồm chat của claim ({@link ChatService}) và của lượt quét nhãn QR
 * ({@link TagChatService}), mới nhất trước. "Chưa đọc" lấy từ thông báo chat chưa đọc của cuộc đó.
 */
@Service
public class ChatListService {

    private static final int MAX_THREADS = 100; // shortcut: 100 cuộc mới nhất, thêm phân trang khi có người vượt

    /**
     * Một dòng của {@code GET /chats}.
     *
     * @param kind {@code claim} hoặc {@code scan}; {@code id} là id claim hoặc id lượt quét
     * @param title tên bên kia của claim; tên nhãn với chủ nhãn, null với người quét (không được biết nhãn của ai)
     * @param lastType {@code text}, {@code image}, {@code location}; null khi claim chưa có tin nào
     * @param lastBody 200 ký tự đầu của tin chữ cuối, null nếu tin cuối không phải chữ
     */
    public record ChatSummaryDto(String kind, String id, String title, String lastType, String lastBody,
            boolean lastMine, OffsetDateTime lastAt, boolean unread) {}

    private final ChatRepository chats;
    private final NotificationService notifications;

    public ChatListService(ChatRepository chats, NotificationService notifications) {
        this.chats = chats;
        this.notifications = notifications;
    }

    public List<ChatSummaryDto> list(Viewer me) {
        return chats.threads(me.id(), MAX_THREADS).stream()
                .map(t -> new ChatSummaryDto(t.kind(), t.id(), t.title(), t.lastType(), t.lastBody(), t.lastMine(),
                        vn(t.lastAt()), t.unread()))
                .toList();
    }

    /**
     * Người gọi đã mở cuộc chat: thông báo chat của cuộc đó thành đã đọc, nhờ vậy tin sau lại có dòng mới trong hộp
     * thư ({@link NotificationService#notifyChat}). Chỉ chạm thông báo của chính người gọi nên không cần kiểm hai bên.
     */
    public void markRead(Viewer me, String kind, String id) {
        NotificationType type = switch (kind) {
            case "claim" -> NotificationType.CHAT_MESSAGE;
            case "scan" -> NotificationType.TAG_MESSAGE;
            default -> throw ApiException.notFound("Không tìm thấy cuộc trò chuyện.");
        };
        notifications.markTargetRead(me.id(), type, id);
    }
}
