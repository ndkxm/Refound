package com.refound.support;

import com.refound.notification.infrastructure.PushClient;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.boot.test.context.TestComponent;
import org.springframework.context.annotation.Primary;

/** Expo Push giả: ghi lại mọi lần gửi, không gọi mạng. Test đếm push phải gọi {@link #reset()} trước. */
@TestComponent
@Primary
public class FakePushClient implements PushClient {

    /** {@code chatTag} null khi không phải thông báo chat. */
    public record Sent(List<String> tokens, String title, String body, Map<String, Object> data, String chatTag) {}

    public final List<Sent> sent = new CopyOnWriteArrayList<>();

    @Override
    public void send(List<String> tokens, String title, String body, Map<String, Object> data) {
        sent.add(new Sent(List.copyOf(tokens), title, body, Map.copyOf(data), null));
    }

    @Override
    public void sendChat(List<String> tokens, String title, String body, Map<String, Object> data, String tag) {
        sent.add(new Sent(List.copyOf(tokens), title, body, Map.copyOf(data), tag));
    }

    /** Push tới một token cụ thể (test chạy song song nhiều người dùng trên cùng context). */
    public List<Sent> to(String token) {
        return sent.stream().filter(s -> s.tokens().contains(token)).toList();
    }

    /** Chỉ push chat tới token đó. */
    public List<Sent> chatTo(String token) {
        return to(token).stream().filter(s -> s.chatTag() != null).toList();
    }

    public void reset() {
        sent.clear();
    }
}
