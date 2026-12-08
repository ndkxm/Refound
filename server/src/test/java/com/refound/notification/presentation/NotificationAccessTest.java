package com.refound.notification.presentation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.refound.notification.application.NotificationService;
import com.refound.notification.domain.NotificationType;
import com.refound.support.IntegrationTest;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.support.TransactionTemplate;

/** Test truy cập chéo X16 (03 §3.4): B đọc / đánh dấu thông báo, gỡ push token của A. */
@IntegrationTest
class NotificationAccessTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TestUsers users;

    @Autowired
    NotificationService notifications;

    @Autowired
    TransactionTemplate tx;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void x16StrangerCannotListOrMarkSomeoneElsesNotification() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        long ofA = notify(a);

        call(b, get("/api/v1/notifications")).andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(0))
                .andExpect(jsonPath("$.unreadCount").value(0));
        call(b, post("/api/v1/notifications/" + ofA + "/read"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        call(b, post("/api/v1/notifications/read-all")).andExpect(status().isNoContent());
        assertThat(unread(ofA)).isTrue();

        call(a, get("/api/v1/notifications")).andExpect(jsonPath("$.items[0].id").value(ofA))
                .andExpect(jsonPath("$.unreadCount").value(1));
        call(a, post("/api/v1/notifications/" + ofA + "/read")).andExpect(status().isNoContent());
        assertThat(unread(ofA)).isFalse();
    }

    @Test
    void x16DeleteAllOnlyClearsOwnInbox() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        long ofA = notify(a);
        notify(b);

        call(b, delete("/api/v1/notifications")).andExpect(status().isNoContent());
        call(b, get("/api/v1/notifications")).andExpect(jsonPath("$.items.length()").value(0))
                .andExpect(jsonPath("$.unreadCount").value(0));
        call(a, get("/api/v1/notifications")).andExpect(jsonPath("$.items[0].id").value(ofA));
    }

    @Test
    void x16StrangerCannotRemoveSomeoneElsesPushToken() throws Exception {
        TestUser a = users.a();
        String token = "ExponentPushToken[" + UUID.randomUUID().toString().replace("-", "") + "]";
        token(a, token, "PUT").andExpect(status().isNoContent());
        token(users.b(), token, "DELETE").andExpect(status().isNoContent());
        assertThat(owner(token)).isEqualTo(a.id());
    }

    @Test
    void noTokenIs401() throws Exception {
        mvc.perform(get("/api/v1/notifications")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/notifications/read-all")).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/v1/notifications")).andExpect(status().isUnauthorized());
    }

    private long notify(TestUser user) {
        tx.executeWithoutResult(s -> notifications.notify(user.id(), NotificationType.CLAIM_SUBMITTED, UUID.randomUUID()));
        return jdbc.queryForObject("select max(id) from refound.notifications where user_id = ?", Long.class, user.id());
    }

    private ResultActions token(TestUser user, String token, String method) throws Exception {
        MockHttpServletRequestBuilder req =
                "PUT".equals(method) ? put("/api/v1/me/push-token") : delete("/api/v1/me/push-token");
        return call(user, req.contentType(MediaType.APPLICATION_JSON).content("{\"token\":\"" + token + "\"}"));
    }

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }

    private boolean unread(long id) {
        return jdbc.queryForObject("select read_at is null from refound.notifications where id = ?", Boolean.class, id);
    }

    private UUID owner(String token) {
        return jdbc.queryForObject("select user_id from refound.push_tokens where token = ?", UUID.class, token);
    }
}
