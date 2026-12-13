package com.refound.notification.application;

import static com.refound.common.Times.vn;

import com.refound.auth.application.ProfileService;
import com.refound.common.ApiException;
import com.refound.common.ApiException.FieldError;
import com.refound.common.WsEventPublisher;
import com.refound.notification.domain.NotificationType;
import com.refound.notification.infrastructure.NotificationRepository;
import com.refound.notification.infrastructure.NotificationRepository.Row;
import com.refound.notification.infrastructure.PushClient;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Thông báo (FR-NOTI-01..03, ADR-08): ghi hộp thư trong transaction của sự kiện gây ra nó; sau commit luôn gửi sự
 * kiện WebSocket {@code notification.created} và push nếu loại đó đang bật. Transaction rollback thì không có dòng nào,
 * không sự kiện, không push.
 */
@Service
public class NotificationService {

    /** Token của {@code expo-notifications}: {@code ExponentPushToken[...]} (bản cũ) hoặc {@code ExpoPushToken[...]}. */
    private static final Pattern EXPO_TOKEN = Pattern.compile("^Expo(nent)?PushToken\\[[A-Za-z0-9_-]{1,100}]$");

    public record NotificationDto(long id, String type, String title, String body, Map<String, String> payload,
            OffsetDateTime readAt, OffsetDateTime createdAt) {}

    public record NotificationPage(List<NotificationDto> items, String nextCursor, int unreadCount) {}

    /** Phát sau khi ghi hộp thư; người nghe chạy sau commit. */
    public record Created(long id, UUID userId, NotificationType type, String targetId) {}

    /**
     * Một tin nhắn chat. {@code senderId} null là chat ẩn danh; {@code newRow} false là hộp thư đã có sẵn dòng chưa
     * đọc của cuộc này nên app không cần tải lại. Người nghe chạy sau commit.
     */
    public record ChatReceived(long id, boolean newRow, UUID userId, NotificationType type, String targetId,
            UUID senderId) {}

    private final NotificationRepository notifications;
    private final PushClient push;
    private final ProfileService profiles;
    private final ApplicationEventPublisher events;
    private final WsEventPublisher ws;
    private final Clock clock;

    public NotificationService(NotificationRepository notifications, PushClient push, ProfileService profiles,
            ApplicationEventPublisher events, WsEventPublisher ws, Clock clock) {
        this.ws = ws;
        this.notifications = notifications;
        this.push = push;
        this.profiles = profiles;
        this.events = events;
        this.clock = clock;
    }

    /**
     * Ghi một thông báo cho {@code userId}. Phải gọi trong transaction: ngoài transaction thì push sau commit không
     * bao giờ chạy, nên ném lỗi ngay thay vì âm thầm mất push.
     *
     * @param targetId claim hoặc tin mà app mở khi chạm ({@code payload.id})
     */
    public void notify(UUID userId, NotificationType type, UUID targetId) {
        notify(userId, type, targetId.toString());
    }

    /** Như trên, cho đối tượng có id số (lượt quét nhãn). */
    public void notify(UUID userId, NotificationType type, long targetId) {
        notify(userId, type, Long.toString(targetId));
    }

    private void notify(UUID userId, NotificationType type, String targetId) {
        requireTransaction();
        long id = notifications.insert(userId, type, targetId, clock.instant());
        events.publishEvent(new Created(id, userId, type, targetId));
    }

    /** Tin nhắn của claim: push từng tin kèm tên người gửi. Hộp thư chỉ giữ một dòng chưa đọc cho mỗi cuộc. */
    public void notifyChat(UUID userId, UUID claimId, UUID senderId) {
        notifyChat(userId, NotificationType.CHAT_MESSAGE, claimId.toString(), senderId);
    }

    /** Như trên cho chat của lượt quét nhãn: hai bên không được biết nhau nên push không có tên. */
    public void notifyTagChat(UUID userId, long scanId) {
        notifyChat(userId, NotificationType.TAG_MESSAGE, Long.toString(scanId), null);
    }

    private void notifyChat(UUID userId, NotificationType type, String targetId, UUID senderId) {
        requireTransaction();
        Optional<Long> unread = notifications.unreadId(userId, type, targetId);
        long id = unread.orElseGet(() -> notifications.insert(userId, type, targetId, clock.instant()));
        events.publishEvent(new ChatReceived(id, unread.isEmpty(), userId, type, targetId, senderId));
    }

    private static void requireTransaction() {
        if (!TransactionSynchronizationManager.isActualTransactionActive()) {
            throw new IllegalStateException("NotificationService.notify phải chạy trong transaction (ADR-08)");
        }
    }

    @TransactionalEventListener // AFTER_COMMIT
    public void push(Created n) {
        ws.send(n.userId(), Map.of("type", "notification.created", "notificationId", n.id()));
        List<String> tokens = enabledTokens(n.userId(), n.type());
        if (!tokens.isEmpty()) {
            push.send(tokens, n.type().title(), n.type().body(), data(n.id(), n.type(), n.targetId()));
        }
    }

    @TransactionalEventListener // AFTER_COMMIT
    public void pushChat(ChatReceived n) {
        if (n.newRow()) {
            ws.send(n.userId(), Map.of("type", "notification.created", "notificationId", n.id()));
        }
        List<String> tokens = enabledTokens(n.userId(), n.type());
        if (tokens.isEmpty()) {
            return;
        }
        String title = n.senderId() == null ? n.type().title()
                : "Tin nhắn mới từ " + profiles.displayName(n.senderId());
        push.sendChat(tokens, title, n.type().body(), data(n.id(), n.type(), n.targetId()),
                n.type().db() + "-" + n.targetId());
    }

    /** Máy của người nhận; rỗng nếu họ đã tắt loại này (FR-NOTI-03). */
    private List<String> enabledTokens(UUID userId, NotificationType type) {
        List<String> tokens = notifications.pushTokens(userId);
        return tokens.isEmpty() || !type.pushEnabled(profiles.notificationPrefs(userId)) ? List.of() : tokens;
    }

    private static Map<String, Object> data(long id, NotificationType type, String targetId) {
        return Map.of("type", type.db(), "screen", type.screen(), "id", targetId, "notificationId", id);
    }

    public NotificationPage list(UUID me, String cursor, int limit) {
        List<Row> rows = notifications.list(me, parseCursor(cursor), limit + 1);
        List<Row> page = rows.subList(0, Math.min(limit, rows.size()));
        String next = rows.size() > limit ? Long.toString(page.getLast().id()) : null;
        return new NotificationPage(page.stream().map(NotificationService::toDto).toList(), next,
                notifications.unreadCount(me));
    }

    /** X16: thông báo của người khác → 404 như không tồn tại. */
    public void markRead(UUID me, long id) {
        if (!notifications.markRead(me, id, clock.instant())) {
            throw ApiException.notFound("Không tìm thấy thông báo.");
        }
    }

    /** Mọi thông báo chưa đọc loại {@code type} về {@code targetId} của chính người gọi → đã đọc; không có thì thôi. */
    public void markTargetRead(UUID me, NotificationType type, String targetId) {
        notifications.markTargetRead(me, type, targetId, clock.instant());
    }

    public void markAllRead(UUID me) {
        notifications.markAllRead(me, clock.instant());
    }

    /** Xóa sạch hộp thông báo của chính người gọi. */
    public void deleteAll(UUID me) {
        notifications.deleteAll(me);
    }

    public void savePushToken(UUID me, String token) {
        notifications.savePushToken(me, requireToken(token), clock.instant());
    }

    public void deletePushToken(UUID me, String token) {
        notifications.deletePushToken(me, requireToken(token));
    }

    private static NotificationDto toDto(Row r) {
        NotificationType t = r.type();
        return new NotificationDto(r.id(), t.db(), t.title(), t.body(), Map.of("screen", t.screen(), "id", r.targetId()),
                r.readAt() == null ? null : vn(r.readAt()), vn(r.createdAt()));
    }

    private static Long parseCursor(String cursor) {
        if (cursor == null || cursor.isBlank()) {
            return null;
        }
        try {
            return Long.parseLong(cursor);
        } catch (NumberFormatException e) {
            throw ApiException.validation(List.of(new FieldError("cursor", "Con trỏ trang không hợp lệ")));
        }
    }

    private static String requireToken(String token) {
        if (token == null || !EXPO_TOKEN.matcher(token).matches()) {
            throw ApiException.validation(List.of(new FieldError("token", "Push token không hợp lệ")));
        }
        return token;
    }
}
