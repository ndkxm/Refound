package com.refound.common;

import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

/**
 * Gửi sự kiện tới {@code /user/queue/events} của một người (06 §6.3). Sự kiện chỉ là tín hiệu để app tải lại qua REST,
 * không mang dữ liệu riêng tư. Gọi sau commit; người không đang nối thì bị bỏ qua (app tải lại khi mở).
 */
@Component
public class WsEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(WsEventPublisher.class);

    private final SimpMessagingTemplate template;

    public WsEventPublisher(SimpMessagingTemplate template) {
        this.template = template;
    }

    /**
     * Không bao giờ ném lỗi: chạy trong {@code afterCommit}, lỗi ở đây sẽ thành 500 cho request đã lưu xong và chặn
     * push sau nó. Mất một sự kiện thì app vẫn tải lại khi nối lại hoặc mở màn.
     */
    public void send(UUID userId, Map<String, ?> event) {
        try {
            template.convertAndSendToUser(userId.toString(), "/queue/events", event);
        } catch (MessagingException e) {
            log.warn("Không gửi được sự kiện WebSocket {} cho {}", event.get("type"), userId, e);
        }
    }
}
