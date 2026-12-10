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

        assertThat(notificationTypes(a)).containsExactly("item_under_review");

        TestUser admin = users.admin();
        call(admin, get("/api/v1/admin/reports")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.itemId == '" + item + "')]").value(org.hamcrest.Matchers.hasSize(3)))
                .andExpect(jsonPath("$[?(@.itemId == '" + item + "')].authorName").value(
                        org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.is("Người A"))))
                .andExpect(jsonPath("$[?(@.itemId == '" + item + "')].itemType").value(
                        org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.is("found"))));
        call(admin, post("/api/v1/admin/items/" + item + "/restore")).andExpect(status().isNoContent());
        assertThat(itemStatus(item)).isEqualTo("open");
        assertThat(reportStatuses(item)).containsOnly("invalid");
        assertThat(notificationTypes(a)).containsExactlyInAnyOrder("item_under_review", "item_restored");
    }

    /** Báo cáo sai trên tin chưa bị ẩn: rời hàng chờ, tin giữ nguyên, tác giả không bị làm phiền. */
    @Test
    void falseReportsOnVisibleItemCanBeDismissed() throws Exception {
        TestUser a = users.a();
        UUID item = items.found(a).insert();
        UUID claimed = items.found(a).status("claimed").insert();
        report(users.b(), item).andExpect(status().isCreated());
        report(users.b(), claimed).andExpect(status().isCreated());

        TestUser admin = users.admin();
        for (UUID id : new UUID[] {item, claimed}) {
            call(admin, post("/api/v1/admin/items/" + id + "/restore")).andExpect(status().isNoContent());
            assertThat(reportStatuses(id)).containsOnly("invalid");
            call(admin, post("/api/v1/admin/items/" + id + "/restore")).andExpect(status().isConflict());
        }
        assertThat(itemStatus(item)).isEqualTo("open");
        assertThat(itemStatus(claimed)).isEqualTo("claimed");
        assertThat(reputation(a)).isZero();
        assertThat(notificationTypes(a)).isEmpty();
        call(admin, get("/api/v1/admin/reports")).andExpect(jsonPath("$[?(@.itemId == '" + item + "')]").isEmpty());
        call(admin, post("/api/v1/admin/items/" + UUID.randomUUID() + "/restore")).andExpect(status().isNotFound());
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
        assertThat(notificationTypes(a)).containsExactlyInAnyOrder("item_under_review", "item_removed");

        call(users.admin(), post("/api/v1/admin/items/" + item + "/remove")).andExpect(status().isConflict());
    }

    /** Tin mới có một báo cáo (chưa tự ẩn) admin vẫn gỡ được; tin đang bàn giao thì không. */
    @Test
    void adminCanRemoveOpenItemBelowThresholdButNotClaimedOne() throws Exception {
        TestUser a = users.a();
        UUID item = items.found(a).insert();
        report(users.b(), item).andExpect(status().isCreated());
        assertThat(itemStatus(item)).isEqualTo("open");

        call(users.admin(), post("/api/v1/admin/items/" + item + "/remove")).andExpect(status().isNoContent());
        assertThat(itemStatus(item)).isEqualTo("closed");
        assertThat(reportStatuses(item)).containsOnly("valid");
        assertThat(reputation(a)).isEqualTo(-10);

        UUID claimed = items.found(a).status("claimed").insert();
        call(users.admin(), post("/api/v1/admin/items/" + claimed + "/remove")).andExpect(status().isConflict());
        assertThat(itemStatus(claimed)).isEqualTo("claimed");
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

    /** C5 hủy có đánh dấu vi phạm: admin xem rồi đóng báo cáo; tranh chấp thì phải xử ở C8. */
    @Test
    void claimReportsCanBeDismissedButNotDisputes() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String cancelled = acceptedClaim(a, b);
        call(a, post("/api/v1/claims/" + cancelled + "/cancel").contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Không đến\",\"reportViolation\":true}")).andExpect(status().isOk());
        String disputed = acceptedClaim(a, users.b());
        call(a, post("/api/v1/claims/" + disputed + "/dispute").contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Không phải chủ\"}")).andExpect(status().isOk());

        TestUser admin = users.admin();
        call(admin, get("/api/v1/admin/reports"))
                .andExpect(jsonPath("$[?(@.claimId == '" + cancelled + "')].claimantName").value(
                        org.hamcrest.Matchers.contains("Người B")))
                .andExpect(jsonPath("$[?(@.claimId == '" + cancelled + "')].finderName").value(
                        org.hamcrest.Matchers.contains("Người A")));
        call(users.c(), post("/api/v1/admin/claims/" + cancelled + "/dismiss")).andExpect(status().isForbidden());
        call(admin, post("/api/v1/admin/claims/" + cancelled + "/dismiss")).andExpect(status().isNoContent());
        call(admin, post("/api/v1/admin/claims/" + cancelled + "/dismiss")).andExpect(status().isConflict());
        call(admin, post("/api/v1/admin/claims/" + disputed + "/dismiss")).andExpect(status().isConflict());
        assertThat(jdbc.queryForList("select status from refound.reports where claim_id = ?::uuid", String.class,
                cancelled)).containsOnly("invalid");
        assertThat(jdbc.queryForList("select status from refound.reports where claim_id = ?::uuid", String.class,
                disputed)).containsOnly("open");
        assertThat(reputation(a)).isZero();
        assertThat(reputation(b)).isZero();
    }

    @Test
    void lockedUserIsRejectedImmediatelyAndCanBeUnlocked() throws Exception {
        TestUser b = users.b();
        TestUser admin = users.admin();
        call(admin, post("/api/v1/admin/users/" + b.id() + "/lock")).andExpect(status().isNoContent());
        call(b, get("/api/v1/me")).andExpect(status().isUnauthorized());
        call(admin, get("/api/v1/admin/users/locked")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == '" + b.id() + "')].displayName").value(
                        org.hamcrest.Matchers.contains("Người B")));
        call(users.c(), get("/api/v1/admin/users/locked")).andExpect(status().isForbidden());
        call(admin, post("/api/v1/admin/users/" + admin.id() + "/lock")).andExpect(status().isConflict());
        call(admin, post("/api/v1/admin/users/" + b.id() + "/unlock")).andExpect(status().isNoContent());
        call(b, get("/api/v1/me")).andExpect(status().isOk());
        call(admin, get("/api/v1/admin/users/locked"))
                .andExpect(jsonPath("$[?(@.id == '" + b.id() + "')]").isEmpty());
    }

    // --- tiện ích ---

    private ResultActions report(TestUser user, UUID item) throws Exception {
        return call(user, post("/api/v1/items/" + item + "/reports").contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Tin lừa đảo\"}"));
    }

    /** Claim của {@code claimant} trên một tin nhặt mới của {@code finder}, đã được chấp nhận. */
    private String acceptedClaim(TestUser finder, TestUser claimant) throws Exception {
        UUID item = items.found(finder).insert();
        String claim = json.readTree(call(claimant, post("/api/v1/items/" + item + "/claims")
                .contentType(MediaType.APPLICATION_JSON).content("{\"answer\":\"Thẻ xe\"}"))
                .andReturn().getResponse().getContentAsString()).get("id").asText();
        call(finder, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isOk());
        return claim;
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

    /** Chỉ các loại kiểm duyệt; thông báo claim của cùng người không liên quan ở đây. */
    private java.util.List<String> notificationTypes(TestUser user) {
        return jdbc.queryForList("""
                select type from refound.notifications
                where user_id = ? and type in ('item_under_review', 'item_restored', 'item_removed')
                """, String.class, user.id());
    }

    private int reputation(TestUser user) {
        return jdbc.queryForObject("select reputation from refound.users where id = ?", Integer.class, user.id());
    }
}
