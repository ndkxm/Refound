package com.refound.notification.infrastructure;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

/** Định dạng theo tài liệu Expo Push API: mảng tin, mỗi tin một token {@code to}. Lỗi của Expo không được ném ra. */
class ExpoPushClientTest {

    static final String URL = "https://exp.test/--/api/v2/push/send";

    MockRestServiceServer server;
    ExpoPushClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        client = new ExpoPushClient(builder.baseUrl(URL).build(), Runnable::run);
    }

    @Test
    void sendsOneMessagePerToken() {
        server.expect(requestTo(URL)).andExpect(method(HttpMethod.POST))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].to").value("ExpoPushToken[a]"))
                .andExpect(jsonPath("$[1].to").value("ExpoPushToken[b]"))
                .andExpect(jsonPath("$[0].title").value("Có yêu cầu nhận đồ"))
                .andExpect(jsonPath("$[0].body").value("Mở để xem."))
                .andExpect(jsonPath("$[0].data.screen").value("claim"))
                .andExpect(jsonPath("$[0].data.notificationId").value(7))
                .andExpect(jsonPath("$[0].channelId").doesNotExist())
                .andRespond(withSuccess("{\"data\":[]}", MediaType.APPLICATION_JSON));
        client.send(List.of("ExpoPushToken[a]", "ExpoPushToken[b]"), "Có yêu cầu nhận đồ", "Mở để xem.",
                Map.of("screen", "claim", "id", "x", "notificationId", 7));
        server.verify();
    }

    /** Chat: ưu tiên cao và kênh riêng để bật popup; {@code tag} để mỗi cuộc chỉ chiếm một dòng trên khay. */
    @Test
    void chatUsesHighPriorityChannelAndTag() {
        server.expect(requestTo(URL))
                .andExpect(jsonPath("$[0].to").value("ExpoPushToken[a]"))
                .andExpect(jsonPath("$[0].title").value("Tin nhắn mới từ An"))
                .andExpect(jsonPath("$[0].priority").value("high"))
                .andExpect(jsonPath("$[0].channelId").value("messages"))
                .andExpect(jsonPath("$[0].tag").value("chat_message-x"))
                .andRespond(withSuccess("{\"data\":[]}", MediaType.APPLICATION_JSON));
        client.sendChat(List.of("ExpoPushToken[a]"), "Tin nhắn mới từ An", "Mở để đọc.", Map.of("id", "x"),
                "chat_message-x");
        server.verify();
    }

    @Test
    void expoErrorIsSwallowed() {
        server.expect(requestTo(URL)).andRespond(withServerError());
        assertThatCode(() -> client.send(List.of("ExpoPushToken[a]"), "t", "b", Map.of())).doesNotThrowAnyException();
        server.verify();
    }
}
