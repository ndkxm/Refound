package com.refound.notification.infrastructure;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Expo Push API ({@code POST /--/api/v2/push/send}, ADR-08). Không đọc receipt, không thử lại: push mất thì người
 * dùng vẫn thấy trong hộp thư (07: shortcut, nâng cấp nếu push hay mất).
 */
@Component
public class ExpoPushClient implements PushClient {

    private static final Logger log = LoggerFactory.getLogger(ExpoPushClient.class);

    private final RestClient http;

    public ExpoPushClient(RestClient.Builder builder, @Value("${refound.notification.expo-push-url}") String url) {
        JdkClientHttpRequestFactory f = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build());
        f.setReadTimeout(Duration.ofSeconds(5)); // chạy sau commit trong luồng request: chậm thì người gọi phải chờ
        this.http = builder.requestFactory(f).baseUrl(url).build();
    }

    @Override
    public void send(List<String> tokens, String title, String body, Map<String, Object> data) {
        // shortcut: một request tối đa 100 tin (giới hạn của Expo); một người không có tới 100 máy.
        List<Map<String, Object>> messages = tokens.stream().limit(100)
                .map(t -> Map.<String, Object>of("to", t, "title", title, "body", body, "data", data, "sound", "default"))
                .toList();
        try {
            http.post().contentType(MediaType.APPLICATION_JSON).body(messages).retrieve().toBodilessEntity();
        } catch (Exception e) { // mạng, 4xx/5xx: bỏ qua, không làm hỏng request đã commit
            log.warn("Expo Push lỗi: {}", e.toString());
        }
    }
}
