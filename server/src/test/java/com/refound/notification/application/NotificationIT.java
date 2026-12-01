package com.refound.notification.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.notification.domain.NotificationType;
import com.refound.support.FakePushClient;
import com.refound.support.IntegrationTest;
import com.refound.support.TestItems;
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

/**
 * ADR-08: hộp thư ghi cùng transaction, push sau commit, rollback thì không gì cả; tắt loại thì vẫn có hộp thư nhưng
 * không push (FR-NOTI-03). Push đếm theo token riêng của từng test vì cả lượt chạy dùng chung một {@link FakePushClient}.
 */
@IntegrationTest
class NotificationIT {

    @Autowired
    MockMvc mvc;

    @Autowired
    TestUsers users;

    @Autowired
    TestItems items;

    @Autowired
    NotificationService notifications;

    @Autowired
    FakePushClient push;

    @Autowired
    TransactionTemplate tx;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    ObjectMapper json;

    @Test
    void commitWritesInboxThenPushes() throws Exception {
        TestUser a = users.a();
        String token = registerToken(a);
        UUID claim = UUID.randomUUID();
        tx.executeWithoutResult(s -> {
            notifications.notify(a.id(), NotificationType.CLAIM_ACCEPTED, claim);
            assertThat(push.to(token)).isEmpty(); // chưa commit thì chưa push
        });

        assertThat(push.to(token)).singleElement().satisfies(p -> {
            assertThat(p.title()).isEqualTo("Yêu cầu được chấp nhận");
            assertThat(p.data()).containsEntry("screen", "claim").containsEntry("id", claim.toString())
                    .containsEntry("type", "claim_accepted");
        });
        call(a, get("/api/v1/notifications")).andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1))
                .andExpect(jsonPath("$.items[0].type").value("claim_accepted"))
                .andExpect(jsonPath("$.items[0].title").value("Yêu cầu được chấp nhận"))
                .andExpect(jsonPath("$.items[0].payload.screen").value("claim"))
                .andExpect(jsonPath("$.items[0].payload.id").value(claim.toString()))
                .andExpect(jsonPath("$.items[0].readAt").doesNotExist());
    }

    /** P1-03 "Kết quả cần có": transaction rollback thì không push (và không có dòng hộp thư). */
    @Test
    void rollbackLeavesNoRowAndNoPush() {
        TestUser a = users.a();
        String token = registerToken(a);
        assertThatThrownBy(() -> tx.executeWithoutResult(s -> {
            notifications.notify(a.id(), NotificationType.CLAIM_SUBMITTED, UUID.randomUUID());
            throw new IllegalStateException("lỗi sau khi ghi thông báo");
        })).isInstanceOf(IllegalStateException.class);

        assertThat(inboxCount(a)).isZero();
        assertThat(push.to(token)).isEmpty();
    }

    @Test
    void notifyOutsideTransactionIsAProgrammingError() {
        TestUser a = users.a();
        assertThatThrownBy(() -> notifications.notify(a.id(), NotificationType.CLAIM_SUBMITTED, UUID.randomUUID()))
                .isInstanceOf(IllegalStateException.class);
        assertThat(inboxCount(a)).isZero();
    }

    @Test
    void switchedOffTypeStillReachesInboxButNotPush() throws Exception {
        TestUser a = users.a();
        String token = registerToken(a);
        call(a, put("/api/v1/me/notification-prefs").contentType(MediaType.APPLICATION_JSON)
                .content("{\"match\":true,\"claim\":false,\"chat\":true,\"expiry\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notificationPrefs.claim").value(false))
                .andExpect(jsonPath("$.notificationPrefs.match").value(true));

        tx.executeWithoutResult(s -> notifications.notify(a.id(), NotificationType.CLAIM_REJECTED, UUID.randomUUID()));
        assertThat(inboxCount(a)).isEqualTo(1);
        assertThat(push.to(token)).isEmpty();
    }

    @Test
    void prefsNeedAllFourSwitches() throws Exception {
        call(users.a(), put("/api/v1/me/notification-prefs").contentType(MediaType.APPLICATION_JSON)
                .content("{\"claim\":false}"))
                .andExpect(status().isBadRequest());
    }

    /** C1 → Finder, C3 → Owner (05 §5.2); đọc một rồi đọc hết. */
    @Test
    void claimEventsNotifyTheOtherParty() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String finderToken = registerToken(a);
        UUID item = items.found(a).insert();
        String body = call(b, post("/api/v1/items/" + item + "/claims").contentType(MediaType.APPLICATION_JSON)
                .content("{\"answer\":\"Thẻ xe\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String claim = json.readTree(body).get("id").asText();

        assertThat(push.to(finderToken)).singleElement()
                .satisfies(p -> assertThat(p.data()).containsEntry("id", claim));
        call(b, get("/api/v1/notifications")).andExpect(jsonPath("$.items.length()").value(0));

        call(a, post("/api/v1/claims/" + claim + "/reject").contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Không đúng đáp án\"}")).andExpect(status().isOk());
        call(a, get("/api/v1/notifications")).andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].type").value("claim_submitted"));
        call(b, get("/api/v1/notifications")).andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].type").value("claim_rejected"))
                .andExpect(jsonPath("$.items[0].payload.id").value(claim));
    }

    @Test
    void readAllClearsUnreadAndPagesByCursor() throws Exception {
        TestUser a = users.a();
        for (int i = 0; i < 3; i++) {
            tx.executeWithoutResult(s -> notifications.notify(a.id(), NotificationType.CLAIM_SUBMITTED, UUID.randomUUID()));
        }
        String first = call(a, get("/api/v1/notifications?limit=2"))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.unreadCount").value(3))
                .andReturn().getResponse().getContentAsString();
        String cursor = first.replaceAll(".*\"nextCursor\":\"(\\d+)\".*", "$1");
        call(a, get("/api/v1/notifications?limit=2&cursor=" + cursor))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.nextCursor").doesNotExist());

        call(a, post("/api/v1/notifications/read-all")).andExpect(status().isNoContent());
        call(a, get("/api/v1/notifications")).andExpect(jsonPath("$.unreadCount").value(0));
    }

    @Test
    void pushTokenMovesToNewOwnerAndRejectsGarbage() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String token = registerToken(a);
        call(b, put("/api/v1/me/push-token").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + token + "\"}")).andExpect(status().isNoContent());
        assertThat(jdbc.queryForObject("select user_id from refound.push_tokens where token = ?", UUID.class, token))
                .isEqualTo(b.id());

        call(a, put("/api/v1/me/push-token").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"khong-phai-token\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("token"));
    }

    // --- tiện ích ---

    private String registerToken(TestUser user) {
        String token = "ExpoPushToken[" + UUID.randomUUID().toString().replace("-", "") + "]";
        try {
            call(user, put("/api/v1/me/push-token").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"token\":\"" + token + "\"}")).andExpect(status().isNoContent());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
        return token;
    }

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }

    private int inboxCount(TestUser user) {
        return jdbc.queryForObject("select count(*) from refound.notifications where user_id = ?", Integer.class, user.id());
    }
}
