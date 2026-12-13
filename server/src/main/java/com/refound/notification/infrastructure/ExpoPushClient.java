package com.refound.notification.infrastructure;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.Executor;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Expo Push API ({@code POST /--/api/v2/push/send}, ADR-08). Gọi HTTP trên luồng riêng: listener sau commit của
 * Spring chạy khi kết nối DB chưa trả về pool (chỉ 3 kết nối, 7.5), chờ Expo ở đó sẽ giữ kết nối. Không đọc receipt,
 * không thử lại: push mất thì người dùng vẫn thấy trong hộp thư (07: shortcut, nâng cấp nếu push hay mất).
 */
@Component
public class ExpoPushClient implements PushClient {

    private static final Logger log = LoggerFactory.getLogger(ExpoPushClient.class);

    private final RestClient http;
    private final Executor executor;

    @Autowired
    public ExpoPushClient(RestClient.Builder builder, @Value("${refound.notification.expo-push-url}") String url) {
        this(builder.requestFactory(timeouts()).baseUrl(url).build(), sender());
    }

    /** Cho test: truyền {@code Runnable::run} để gửi ngay trên luồng gọi. */
    ExpoPushClient(RestClient http, Executor executor) {
        this.http = http;
        this.executor = executor;
    }

    /** Kênh thông báo chat app tạo lúc đăng ký push ({@code use-push.ts}); máy chưa có kênh này thì không hiện gì. */
    private static final String CHAT_CHANNEL = "messages";

    @Override
    public void send(List<String> tokens, String title, String body, Map<String, Object> data) {
        send(tokens, Map.of("title", title, "body", body, "data", data, "sound", "default"));
    }

    @Override
    public void sendChat(List<String> tokens, String title, String body, Map<String, Object> data, String tag) {
        send(tokens, Map.of("title", title, "body", body, "data", data, "sound", "default",
                "priority", "high", "channelId", CHAT_CHANNEL, "tag", tag));
    }

    private void send(List<String> tokens, Map<String, Object> message) {
        // shortcut: một request tối đa 100 tin (giới hạn của Expo); một người không có tới 100 máy.
        List<Map<String, Object>> messages = tokens.stream().limit(100).map(t -> {
            Map<String, Object> m = new HashMap<>(message);
            m.put("to", t);
            return m;
        }).toList();
        executor.execute(() -> {
            try {
                http.post().contentType(MediaType.APPLICATION_JSON).body(messages).retrieve().toBodilessEntity();
            } catch (Exception e) { // mạng, 4xx/5xx: bỏ qua, thông báo đã nằm trong hộp thư
                log.warn("Expo Push lỗi: {}", e.toString());
            }
        });
    }

    /** Hai luồng, hàng chờ 200; đầy thì bỏ push (vẫn còn hộp thư) thay vì chặn request. */
    private static Executor sender() {
        return new ThreadPoolExecutor(2, 2, 0, TimeUnit.SECONDS, new ArrayBlockingQueue<>(200), r -> {
            Thread t = new Thread(r, "expo-push");
            t.setDaemon(true);
            return t;
        }, (r, pool) -> log.warn("Hàng chờ Expo Push đầy, bỏ một lượt push"));
    }

    private static JdkClientHttpRequestFactory timeouts() {
        JdkClientHttpRequestFactory f = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
        f.setReadTimeout(Duration.ofSeconds(10));
        return f;
    }
}
