package com.refound.common;

import java.util.Map;
import java.util.UUID;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

/**
 * Gửi sự kiện tới {@code /user/queue/events} của một người (06 §6.3). Sự kiện chỉ là tín hiệu để app tải lại qua REST,
 * không mang dữ liệu riêng tư. Gọi sau commit; người không đang nối thì bị bỏ qua (app tải lại khi mở).
 */
@Component
public class WsEventPublisher {

    private final SimpMessagingTemplate template;

    public WsEventPublisher(SimpMessagingTemplate template) {
        this.template = template;
    }

    public void send(UUID userId, Map<String, ?> event) {
        template.convertAndSendToUser(userId.toString(), "/queue/events", event);
    }
}
