package com.refound.claim.presentation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.claim.application.ClaimService;
import com.refound.common.ApiException;
import com.refound.common.Viewer;
import com.refound.support.IntegrationTest;
import com.refound.support.TestItems;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * Luồng claim qua API (05 §5.2: C1–C5, C7) và tác dụng lên tin (I3, I4). A nhặt được (Finder), B và C là người
 * nhận. Test truy cập chéo X9–X12 nằm ở {@code ClaimAccessTest} (người làm tự viết, AGENTS.md).
 */
@IntegrationTest
class ClaimFlowIT {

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

    @Autowired
    ClaimService service;

    /** FR-ITEM-07: ảnh thẻ chỉ hiện cho chủ sau khi người nhặt chấp nhận; trước đó và với tin, không có ảnh. */
    @Test
    void sensitiveImagesOnlyAfterAccept() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = items.found(a).category("student_card").images(2).insert();

        UUID claim = submit(b, item, "MSSV 2152");
        call(b, get("/api/v1/claims/" + claim)).andExpect(jsonPath("$.images").doesNotExist())
                .andExpect(jsonPath("$.item.thumbUrl").doesNotExist());

        call(a, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isOk());
        call(b, get("/api/v1/claims/" + claim)).andExpect(jsonPath("$.images.length()").value(2))
                .andExpect(jsonPath("$.item.thumbUrl").doesNotExist()); // dòng tóm tắt vẫn theo luật công khai
        call(b, get("/api/v1/items/" + item)).andExpect(jsonPath("$.images.length()").value(0));
        call(users.c(), get("/api/v1/items/" + item)).andExpect(jsonPath("$.images.length()").value(0));
    }

    @Test
    void submitThenAcceptMovesItemToClaimedAndRevealsExactLocation() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = items.found(a).at(10.8705, 106.8035).insert();

        call(b, get("/api/v1/items/" + item + "/question"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.question").value("Trong ví có gì?"));

        UUID claim = submit(b, item, "  Thẻ xe  ");
        call(b, get("/api/v1/claims/" + claim))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("submitted"))
                .andExpect(jsonPath("$.role").value("claimant"))
                .andExpect(jsonPath("$.answer").value("Thẻ xe"))
                .andExpect(jsonPath("$.exactLocation").doesNotExist());

        call(a, post("/api/v1/claims/" + claim + "/accept"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("accepted"))
                .andExpect(jsonPath("$.role").value("finder"));
        assertThat(itemStatus(item)).isEqualTo("claimed");
        assertThat(jdbc.queryForObject("select count(*) from refound.handovers where claim_id = ?", Integer.class, claim))
                .isEqualTo(1);

        // 03 §3.2: claimant được chấp nhận thấy vị trí chính xác và ảnh
        call(b, get("/api/v1/claims/" + claim))
                .andExpect(jsonPath("$.exactLocation.lat").value(10.8705))
                .andExpect(jsonPath("$.images.length()").value(1));
    }

    @Test
    void secondOpenClaimOnSameItemIsRefused() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = items.found(a).insert();
        submit(b, item, "Thẻ xe");
        call(b, post("/api/v1/items/" + item + "/claims").contentType(MediaType.APPLICATION_JSON)
                .content("{\"answer\":\"Thẻ khác\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CLAIM_ALREADY_OPEN"));
    }

    /** BR-05: uy tín 0 → tối đa 3 lần bị từ chối; rút không bị đếm. */
    @Test
    void rejectionsCountTowardsAttemptLimitButWithdrawDoesNot() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = items.found(a).insert();

        UUID withdrawn = submit(b, item, "Đoán bừa");
        call(b, post("/api/v1/claims/" + withdrawn + "/withdraw"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("cancelled"));

        for (int i = 0; i < 3; i++) {
            UUID claim = submit(b, item, "Sai lần " + i);
            reason(a, claim, "reject", "Không đúng đáp án").andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("rejected"))
                    .andExpect(jsonPath("$.rejectReason").value("Không đúng đáp án"));
        }
        call(b, post("/api/v1/items/" + item + "/claims").contentType(MediaType.APPLICATION_JSON)
                .content("{\"answer\":\"Lần thứ tư\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("ATTEMPT_LIMIT"));
    }

    @Test
    void rejectNeedsReasonOfAtLeastFiveCharacters() throws Exception {
        TestUser a = users.a();
        UUID claim = submit(users.b(), items.found(a).insert(), "Thẻ xe");
        reason(a, claim, "reject", "Sai").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("reason"));
    }

    @Test
    void cancelAfterAcceptReopensItemAndCanReport() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = items.found(a).insert();
        UUID claim = submit(b, item, "Thẻ xe");
        call(a, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isOk());

        call(b, post("/api/v1/claims/" + claim + "/cancel").contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Người nhặt không đến\",\"reportViolation\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("cancelled"))
                .andExpect(jsonPath("$.cancelReason").value("Người nhặt không đến"))
                .andExpect(jsonPath("$.exactLocation").doesNotExist());
        assertThat(itemStatus(item)).isEqualTo("open");
        assertThat(reports(claim)).isEqualTo(1);

        // tin mở lại: người khác gửi claim được
        submit(users.c(), item, "Thẻ xe");
    }

    @Test
    void disputeReopensItemAndCreatesReport() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = items.found(a).insert();
        UUID claim = submit(b, item, "Thẻ xe");
        call(a, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isOk());

        reason(a, claim, "dispute", "Người này không phải chủ").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("disputed"));
        assertThat(itemStatus(item)).isEqualTo("open");
        assertThat(reports(claim)).isEqualTo(1);
    }

    @Test
    void invalidTransitionsAre409() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID claim = submit(b, items.found(a).insert(), "Thẻ xe");
        // hủy (C5) chỉ sau khi đã chấp nhận; khi đang chờ thì người gửi phải rút (C4)
        reason(b, claim, "cancel", "Đổi ý").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATE"));
        reason(a, claim, "reject", "Không đúng đáp án").andExpect(status().isOk());
        call(a, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isConflict());
    }

    @Test
    void claimOnClosedItemIsRefused() throws Exception {
        UUID item = items.found(users.a()).status("closed").insert();
        // tin đã đóng người lạ không được biết là có (03 §3.3)
        call(users.b(), post("/api/v1/items/" + item + "/claims").contentType(MediaType.APPLICATION_JSON)
                .content("{\"answer\":\"Thẻ xe\"}"))
                .andExpect(status().isNotFound());
    }

    /** C4b (05 I7, I13): đóng hay xóa tin thì claim đang chờ bị từ chối kèm lý do; claim đã kết thúc giữ nguyên. */
    @Test
    void closingOrDeletingItemRejectsPendingClaims() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        TestUser c = users.c();
        UUID closed = items.found(a).insert();
        UUID pending = submit(b, closed, "Thẻ xe");
        UUID withdrawn = submit(c, closed, "Thẻ xe buýt");
        call(c, post("/api/v1/claims/" + withdrawn + "/withdraw")).andExpect(status().isOk());

        call(a, post("/api/v1/items/" + closed + "/close").contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Đã gửi phòng bảo vệ\"}"))
                .andExpect(status().isOk());
        call(b, get("/api/v1/claims/" + pending))
                .andExpect(jsonPath("$.status").value("rejected"))
                .andExpect(jsonPath("$.rejectReason").value("Người đăng đã đóng tin này."));
        assertThat(claimStatus(withdrawn)).isEqualTo("cancelled");

        UUID deleted = items.found(a).insert();
        UUID onDeleted = submit(b, deleted, "Thẻ xe");
        call(a, delete("/api/v1/items/" + deleted)).andExpect(status().isNoContent());
        assertThat(claimStatus(onDeleted)).isEqualTo("rejected");
    }

    @Test
    void listShowsOwnClaimsByRole() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = items.found(a).insert();
        UUID claim = submit(b, item, "Thẻ xe");

        call(b, get("/api/v1/claims?role=claimant"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(claim.toString()))
                .andExpect(jsonPath("$.items[0].item.id").value(item.toString()))
                .andExpect(jsonPath("$.items[0].role").value("claimant"));
        call(b, get("/api/v1/claims?role=finder")).andExpect(jsonPath("$.items.length()").value(0));
        call(a, get("/api/v1/claims?role=finder")).andExpect(jsonPath("$.items[0].id").value(claim.toString()));
    }

    /** P1-05 "Kết quả cần có": hai luồng cùng chấp nhận hai claim của cùng một tin → chỉ một thành công (C2). */
    @Test
    void concurrentAcceptsOnlyOneWins() throws Exception {
        TestUser a = users.a();
        UUID item = items.found(a).insert();
        UUID first = submit(users.b(), item, "Thẻ xe");
        UUID second = submit(users.c(), item, "Thẻ xe buýt");
        Viewer finder = new Viewer(a.id(), false);

        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        List<Future<String>> results = new ArrayList<>();
        for (UUID claim : List.of(first, second)) {
            Callable<String> accept = () -> {
                start.await();
                try {
                    service.accept(finder, claim);
                    return "ok";
                } catch (ApiException e) {
                    return e.code();
                }
            };
            results.add(pool.submit(accept));
        }
        start.countDown();
        List<String> outcomes = new ArrayList<>();
        for (Future<String> f : results) {
            outcomes.add(f.get());
        }
        pool.shutdown();

        assertThat(outcomes).containsExactlyInAnyOrder("ok", "INVALID_STATE");
        assertThat(jdbc.queryForObject(
                "select count(*) from refound.claims where found_item_id = ? and status = 'accepted'", Integer.class, item))
                .isEqualTo(1);
        assertThat(itemStatus(item)).isEqualTo("claimed");
    }

    /** C5b, C6: QR đúng → xong; tin found và tin lost gắn kèm → returned, claim chờ khác bị từ chối, Finder +10. */
    @Test
    void qrHandoverCompletesClaimAndRewardsFinder() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        TestUser c = users.c();
        UUID item = items.found(a).insert();
        UUID lost = items.lost(b).insert();
        UUID other = submit(c, item, "Đoán");
        UUID claim = claimId(call(b, post("/api/v1/items/" + item + "/claims").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(java.util.Map.of("answer", "Thẻ xe", "lostItemId", lost))))
                .andExpect(status().isCreated()));
        call(a, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isOk());
        String code = code(a, claim);

        scan(b, claim, code).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("completed"));
        assertThat(itemStatus(item)).isEqualTo("returned");
        assertThat(itemStatus(lost)).isEqualTo("returned");
        assertThat(claimStatus(other)).isEqualTo("rejected");
        assertThat(handover(claim, "method")).isEqualTo("qr");
        assertThat(reputation(a)).isEqualTo(10);
        assertThat(notifications(a, "handover_done")).isEqualTo(1);
        assertThat(notifications(b, "handover_done")).isEqualTo(1);

        scan(b, claim, code).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_STATE"));
        assertThat(reputation(a)).isEqualTo(10);
    }

    /** Chống cày điểm bằng hai tài khoản: cùng cặp người nhặt – người nhận chỉ được +10 lần đầu; người nhận khác thì được. */
    @Test
    void qrRewardOnlyOncePerFinderClaimantPair() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        TestUser c = users.c();
        for (TestUser claimant : java.util.List.of(b, b, c)) {
            UUID claim = submit(claimant, items.found(a).insert(), "Thẻ xe");
            call(a, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isOk());
            scan(claimant, claim, code(a, claim)).andExpect(status().isOk());
        }
        assertThat(reputation(a)).isEqualTo(20); // b lần đầu +10, b lần hai 0, c +10
    }

    @Test
    void wrongExpiredOrReplacedCodeIs409() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID claim = submit(b, items.found(a).insert(), "Thẻ xe");
        call(a, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isOk());

        scan(b, claim, "khong-phai-ma").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("HANDOVER_CODE_INVALID"));
        String old = code(a, claim);
        String fresh = code(a, claim);
        scan(b, claim, old).andExpect(jsonPath("$.code").value("HANDOVER_CODE_INVALID"));
        jdbc.update("update refound.handovers set code_expires_at = now() - interval '1 second' where claim_id = ?",
                claim);
        scan(b, claim, fresh).andExpect(jsonPath("$.code").value("HANDOVER_CODE_INVALID"));
        assertThat(claimStatus(claim)).isEqualTo("accepted");
    }

    /** C6b: lý do 10–200 ký tự, không cộng uy tín. */
    @Test
    void manualCompleteNeedsReasonAndGivesNoReputation() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = items.found(a).insert();
        UUID claim = submit(b, item, "Thẻ xe");
        call(a, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isOk());

        reason(a, claim, "manual-complete", "Đã trả").andExpect(status().isBadRequest());
        reason(a, claim, "manual-complete", "Chủ quên điện thoại, đã đưa tận tay")
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("completed"));
        assertThat(itemStatus(item)).isEqualTo("returned");
        assertThat(handover(claim, "method")).isEqualTo("manual");
        assertThat(reputation(a)).isZero();
    }

    // --- tiện ích ---

    private String code(TestUser finder, UUID claim) throws Exception {
        return json.readTree(call(finder, post("/api/v1/claims/" + claim + "/handover-code"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.expiresAt").exists())
                .andReturn().getResponse().getContentAsString()).get("code").asText();
    }

    private ResultActions scan(TestUser user, UUID claim, String code) throws Exception {
        return call(user, post("/api/v1/claims/" + claim + "/handover").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(java.util.Map.of("code", code))));
    }

    private UUID claimId(ResultActions created) throws Exception {
        return UUID.fromString(json.readTree(created.andReturn().getResponse().getContentAsString()).get("id").asText());
    }

    private String handover(UUID claim, String column) {
        return jdbc.queryForObject("select " + column + " from refound.handovers where claim_id = ?", String.class,
                claim);
    }

    private int reputation(TestUser user) {
        return jdbc.queryForObject("select reputation from refound.users where id = ?", Integer.class, user.id());
    }

    private int notifications(TestUser user, String type) {
        return jdbc.queryForObject("select count(*) from refound.notifications where user_id = ? and type = ?",
                Integer.class, user.id(), type);
    }

    private UUID submit(TestUser user, UUID item, String answer) throws Exception {
        String body = call(user, post("/api/v1/items/" + item + "/claims").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(java.util.Map.of("answer", answer))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        JsonNode node = json.readTree(body);
        return UUID.fromString(node.get("id").asText());
    }

    private ResultActions reason(TestUser user, UUID claim, String action, String reason) throws Exception {
        return call(user, post("/api/v1/claims/" + claim + "/" + action).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(java.util.Map.of("reason", reason))));
    }

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }

    private String itemStatus(UUID item) {
        return jdbc.queryForObject("select status from refound.items where id = ?", String.class, item);
    }

    private String claimStatus(UUID claim) {
        return jdbc.queryForObject("select status from refound.claims where id = ?", String.class, claim);
    }

    private int reports(UUID claim) {
        return jdbc.queryForObject("select count(*) from refound.reports where claim_id = ?", Integer.class, claim);
    }
}
