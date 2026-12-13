package com.refound.notification.infrastructure;

import java.util.List;
import java.util.Map;

/** Gửi push tới các máy của một người (ADR-08). Lỗi thì bỏ qua: thông báo vẫn nằm trong hộp thư. */
public interface PushClient {

    void send(List<String> tokens, String title, String body, Map<String, Object> data);

    /**
     * Thông báo chat: bật popup trên máy. Thông báo sau cùng {@code tag} thay thông báo trước trên khay, vẫn kêu lại.
     */
    void sendChat(List<String> tokens, String title, String body, Map<String, Object> data, String tag);
}
