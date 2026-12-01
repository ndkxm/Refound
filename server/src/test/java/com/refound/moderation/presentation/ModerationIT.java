package com.refound.moderation.presentation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.support.IntegrationTest;
import com.refound.support.TestItems;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Kiểm duyệt (05 I10–I12, C8, FR-AUTH-03). A đăng tin; B, C, D báo cáo; admin xử lý. */
@IntegrationTest
class ModerationIT {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    @Autowired
    TestUsers users;

    @Autowired
    TestItems items;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void threeReportersHideItemAndAdminRestores() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        TestUser c = users.c();
        UUID item = items.found(a).insert();
        report(b, item).andExpect(status().isCreated());
        report(c, item).andExpect(status().isCreated());
        report(c, item).andExpect(status().isConflict()) // một người một lần: vẫn 2 người
                .andExpect(jsonPath("$.code").value("ALREADY_REPORTED"));
        assertThat(itemStatus(item)).isEqualTo("open");

        report(users.c(), item).andExpect(status().isCreated()); // người thứ ba
        assertThat(itemStatus(item)).isEqualTo("under_review");
        call(b, get("/api/v1/items/" + item)).andExpect(status().isNotFound()); // ẩn với người khác

        TestUser admin = users.admin();
        call(admin, get("/api/v1/admin/reports")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.itemId == '" + item + "')]").value(org.hamcrest.Matchers.hasSize(3)));
        call(admin, post("/api/v1/admin/items/" + item + "/restore")).andExpect(status().isNoContent());
        assertThat(itemStatus(item)).isEqualTo("open");
        assertThat(reportStatuses(item)).containsOnly("invalid");
    }

    @Test
    void authorCannotReportOwnItem() throws Exception {
        TestUser a = users.a();
        report(a, items.found(a).insert()).andExpect(status().isForbidden());
    }

    @Test
    void adminRemoveClosesItemPenalisesAuthorAndRejectsPendingClaims() throws Exception {
        TestUser a = users.a();
        UUID item = items.found(a).insert();
        TestUser b = users.b();
        UUID claim = UUID.fromString(json.readTree(call(b, post("/api/v1/items/" + item + "/claims")
                .contentType(MediaType.APPLICATION_JSON).content("{\"answer\":\"Thẻ xe\"}"))
                .andReturn().getResponse().getContentAsString()).get("id").asText());
        for (int i = 0; i < 3; i++) {
            report(users.c(), item).andExpect(status().isCreated());
        }
        assertThat(itemStatus(item)).isEqualTo("under_review");

        call(users.admin(), post("/api/v1/admin/items/" + item + "/remove")).andExpect(status().isNoContent());
        assertThat(itemStatus(item)).isEqualTo("closed");
        assertThat(reportStatuses(item)).containsOnly("valid");
        assertThat(reputation(a)).isEqualTo(-10);
        assertThat(jdbc.queryForObject("select status from refound.claims where id = ?", String.class, claim))
                .isEqualTo("rejected");

        call(users.admin(), post("/api/v1/admin/items/" + item + "/remove")).andExpect(status().isConflict());
    }

    @Test
    void resolveDisputePenalisesFaultParty() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = items.found(a).insert();
        String claim = json.readTree(call(b, post("/api/v1/items/" + item + "/claims")
                .contentType(MediaType.APPLICATION_JSON).content("{\"answer\":\"Thẻ xe\"}"))
                .andReturn().getResponse().getContentAsString()).get("id").asText();
        call(a, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isOk());
        call(a, post("/api/v1/claims/" + claim + "/dispute").contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Không phải chủ\"}")).andExpect(status().isOk());

        TestUser admin = users.admin();
        resolve(admin, claim, users.c().id()).andExpect(status().isBadRequest()); // không phải một bên
        resolve(admin, claim, b.id()).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("cancelled"));
        assertThat(reputation(b)).isEqualTo(-10);
        assertThat(reputation(a)).isZero();
        assertThat(jdbc.queryForList("select status from refound.reports where claim_id = ?::uuid", String.class,
                claim)).containsOnly("valid");
        resolve(admin, claim, null).andExpect(status().isConflict());

        call(b, get("/api/v1/reputation-events")).andExpect(jsonPath("$[0].delta").value(-10))
                .andExpect(jsonPath("$[0].reason").value("dispute_fault"));
    }

    @Test
    void lockedUserIsRejectedImmediatelyAndCanBeUnlocked() throws Exception {
        TestUser b = users.b();
        TestUser admin = users.admin();
        call(admin, post("/api/v1/admin/users/" + b.id() + "/lock")).andExpect(status().isNoContent());
        call(b, get("/api/v1/me")).andExpect(status().isUnauthorized());
        call(admin, post("/api/v1/admin/users/" + admin.id() + "/lock")).andExpect(status().isConflict());
        call(admin, post("/api/v1/admin/users/" + b.id() + "/unlock")).andExpect(status().isNoContent());
        call(b, get("/api/v1/me")).andExpect(status().isOk());
    }

    // --- tiện ích ---

    private ResultActions report(TestUser user, UUID item) throws Exception {
        return call(user, post("/api/v1/items/" + item + "/reports").contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Tin lừa đảo\"}"));
    }

    private ResultActions resolve(TestUser admin, String claim, UUID fault) throws Exception {
        return call(admin, post("/api/v1/admin/claims/" + claim + "/resolve").contentType(MediaType.APPLICATION_JSON)
                .content(fault == null ? "{}" : json.writeValueAsString(Map.of("faultUserId", fault))));
    }

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }

    private String itemStatus(UUID item) {
        return jdbc.queryForObject("select status from refound.items where id = ?", String.class, item);
    }

    private java.util.List<String> reportStatuses(UUID item) {
        return jdbc.queryForList("select status from refound.reports where item_id = ?", String.class, item);
    }

    private int reputation(TestUser user) {
        return jdbc.queryForObject("select reputation from refound.users where id = ?", Integer.class, user.id());
    }
}
