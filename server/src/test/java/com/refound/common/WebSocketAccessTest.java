package com.refound.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.support.IntegrationTest;
import com.refound.support.TestItems;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import java.lang.reflect.Type;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.MediaType;
import org.springframework.messaging.converter.MappingJackson2MessageConverter;
import org.springframework.messaging.simp.stomp.StompFrameHandler;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

/**
 * X20 (CONNECT không có / sai JWT bị từ chối) và X21 (người ngoài không nhận sự kiện claim của A–B), 03 §3.4. Nối
 * STOMP thật vào cổng của server test.
 */
@IntegrationTest
class WebSocketAccessTest {

    @LocalServerPort
    int port;

    @Autowired
    TestUsers users;

    @Autowired
    TestItems items;

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    WebSocketStompClient client;

    @BeforeEach
    void setUp() {
        client = new WebSocketStompClient(new StandardWebSocketClient());
        client.setMessageConverter(new MappingJackson2MessageConverter());
    }

    @AfterEach
    void tearDown() {
        client.stop();
    }

    @Test
    void x20ConnectWithoutOrWithBadJwtIsRefused() {
        assertThatThrownBy(() -> connect(null)).isInstanceOf(ExecutionException.class);
        assertThatThrownBy(() -> connect("Bearer khong-phai-jwt")).isInstanceOf(ExecutionException.class);
    }

    @Test
    void x20BlockedAccountIsRefused() {
        TestUser a = users.a();
        users.setStatus(a, "locked");
        assertThatThrownBy(() -> connect(a.bearer())).isInstanceOf(ExecutionException.class);
    }

    @Test
    void x21OnlyBothPartiesReceiveClaimEvents() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        TestUser c = users.c();
        BlockingQueue<Map<String, Object>> ofA = listen(a);
        BlockingQueue<Map<String, Object>> ofB = listen(b);
        BlockingQueue<Map<String, Object>> ofC = listen(c);
        Thread.sleep(500); // SUBSCRIBE xử lý bất đồng bộ

        UUID item = items.found(a).insert();
        String created = mvc.perform(post("/api/v1/items/" + item + "/claims").header("Authorization", b.bearer())
                .contentType(MediaType.APPLICATION_JSON).content("{\"answer\":\"Thẻ xe\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String claim = json.readTree(created).get("id").asText();
        mvc.perform(post("/api/v1/claims/" + claim + "/accept").header("Authorization", a.bearer()))
                .andExpect(status().isOk());

        assertThat(next(ofA, "claim.updated")).containsEntry("claimId", claim).containsEntry("status", "accepted");
        assertThat(next(ofB, "claim.updated")).containsEntry("claimId", claim);
        assertThat(next(ofB, "notification.created")).containsKey("notificationId"); // CLAIM_ACCEPTED cho B
        assertThat(ofC.poll(1, TimeUnit.SECONDS)).isNull();
    }

    @Test
    void sendAndOtherSubscriptionsAreRefused() throws Exception {
        TestUser a = users.a();
        StompSession session = connect(a.bearer());
        session.send("/app/anything", Map.of("x", 1));
        Thread.sleep(500);
        assertThat(session.isConnected()).isFalse(); // lỗi ở frame SEND → server đóng phiên
    }

    // --- tiện ích ---

    private StompSession connect(String bearer) throws Exception {
        StompHeaders headers = new StompHeaders();
        if (bearer != null) {
            headers.add("Authorization", bearer);
        }
        return client.connectAsync("ws://localhost:" + port + "/ws", new WebSocketHttpHeaders(), headers,
                new StompSessionHandlerAdapter() {}).get(5, TimeUnit.SECONDS);
    }

    private BlockingQueue<Map<String, Object>> listen(TestUser user) throws Exception {
        BlockingQueue<Map<String, Object>> queue = new LinkedBlockingQueue<>();
        connect(user.bearer()).subscribe("/user/queue/events", new StompFrameHandler() {
            @Override
            public Type getPayloadType(StompHeaders headers) {
                return Map.class;
            }

            @Override
            @SuppressWarnings("unchecked")
            public void handleFrame(StompHeaders headers, Object payload) {
                queue.add((Map<String, Object>) payload);
            }
        });
        return queue;
    }

    /** Sự kiện đầu tiên có {@code type} trong 5 giây, bỏ các loại khác. */
    private static Map<String, Object> next(BlockingQueue<Map<String, Object>> queue, String type)
            throws InterruptedException {
        long until = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
        while (System.nanoTime() < until) {
            Map<String, Object> e = queue.poll(200, TimeUnit.MILLISECONDS);
            if (e != null && type.equals(e.get("type"))) {
                return e;
            }
        }
        throw new AssertionError("Không nhận được " + type);
    }
}
