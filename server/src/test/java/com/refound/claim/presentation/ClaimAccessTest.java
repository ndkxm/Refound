package com.refound.claim.presentation;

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
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * Test truy cập chéo X9–X12, X26 (03 §3.4) cho claim. A nhặt được (Finder), B gửi claim (Claimant), C là người
 * ngoài. Người ngoài không được biết claim tồn tại → 404; là một bên nhưng sai vai → 403. Mỗi lần bị từ chối thì
 * dữ liệu không đổi. {@code handover-code}, {@code manual-complete} của X12 thêm ở P1-06.
 */
@IntegrationTest
class ClaimAccessTest {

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

    // --- X9: claim tin của chính mình ---

    @Test
    void x9AuthorCannotClaimOwnItem() throws Exception {
        TestUser a = users.a();
        UUID item = items.found(a).insert();
        forbidden(call(a, get("/api/v1/items/" + item + "/question")));
        forbidden(submit(a, item, null));
        assertThat(claimsOn(item)).isZero();
    }

    // --- X10: gắn tin mất của người khác ---

    @Test
    void x10CannotAttachSomeoneElsesLostItem() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        TestUser c = users.c();
        UUID found = items.found(a).insert();
        UUID lostOfC = items.lost(c).insert();
        forbidden(submit(b, found, lostOfC));
        assertThat(claimsOn(found)).isZero();

        // tin mất của chính B thì được
        submit(b, found, items.lost(b).insert()).andExpect(status().isCreated());
    }

    // --- X11: người ngoài xem hoặc thao tác claim ---

    @Test
    void x11OutsiderCannotSeeOrTouchClaim() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        TestUser c = users.c();
        UUID claim = newClaim(a, b);

        notFound(call(c, get(claimUrl(claim))));
        notFound(call(c, post(claimUrl(claim) + "/accept")));
        notFound(reason(c, claim, "reject", "Không đúng đáp án"));
        notFound(call(c, post(claimUrl(claim) + "/withdraw")));
        notFound(reason(c, claim, "cancel", "Hủy giùm"));
        notFound(reason(c, claim, "dispute", "Không phải chủ"));
        call(c, get("/api/v1/claims")).andExpect(status().isOk()).andExpect(jsonPath("$.items.length()").value(0));
        assertThat(claimStatus(claim)).isEqualTo("submitted");
    }

    @Test
    void x11OutsiderCannotSeeAcceptedClaimWithExactLocation() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = items.found(a).at(10.8705, 106.8035).insert();
        UUID claim = claimId(submit(b, item, null));
        call(a, post(claimUrl(claim) + "/accept")).andExpect(status().isOk());

        String body = call(users.c(), get(claimUrl(claim))).andExpect(status().isNotFound())
                .andReturn().getResponse().getContentAsString();
        assertThat(body).doesNotContain("10.8705").doesNotContain("Thẻ xe");
    }

    /** 03 §3.2: admin xem siêu dữ liệu và lý do, không thấy câu hỏi, câu trả lời; không thao tác thay hai bên. */
    @Test
    void adminSeesMetadataOnlyAndCannotAct() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        TestUser admin = users.admin();
        UUID claim = newClaim(a, b);

        call(admin, get(claimUrl(claim))).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("submitted"))
                .andExpect(jsonPath("$.role").doesNotExist())
                .andExpect(jsonPath("$.question").doesNotExist())
                .andExpect(jsonPath("$.answer").doesNotExist());
        notFound(call(admin, post(claimUrl(claim) + "/accept")));
        notFound(call(admin, post(claimUrl(claim) + "/withdraw")));
        assertThat(claimStatus(claim)).isEqualTo("submitted");
    }

    // --- X12: một bên làm việc của bên kia ---

    @Test
    void x12ClaimantCannotDoFinderActions() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID claim = newClaim(a, b);
        forbidden(call(b, post(claimUrl(claim) + "/accept")));
        forbidden(reason(b, claim, "reject", "Tự từ chối mình"));
        assertThat(claimStatus(claim)).isEqualTo("submitted");
        assertThat(itemStatusOf(claim)).isEqualTo("open");
    }

    @Test
    void x12ClaimantCannotMakeCodeOrCompleteForFinder() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID claim = acceptedClaim(a, b);
        forbidden(call(b, post(claimUrl(claim) + "/handover-code")));
        forbidden(reason(b, claim, "manual-complete", "Tôi tự xác nhận đã nhận lại"));
        assertThat(claimStatus(claim)).isEqualTo("accepted");
        assertThat(jdbc.queryForObject("select code_hash is null from refound.handovers where claim_id = ?",
                Boolean.class, claim)).isTrue();
    }

    // --- X13: quét QR ---

    @Test
    void x13FinderCannotScanOwnCodeAndOutsiderGets404() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        TestUser c = users.c();
        UUID claim = acceptedClaim(a, b);
        String code = json.readTree(call(a, post(claimUrl(claim) + "/handover-code")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("code").asText();

        forbidden(scan(a, claim, code));
        notFound(scan(c, claim, code));
        assertThat(claimStatus(claim)).isEqualTo("accepted");

        scan(b, claim, code).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("completed"));
    }

    @Test
    void finderCannotWithdrawForClaimant() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID claim = newClaim(a, b);
        forbidden(call(a, post(claimUrl(claim) + "/withdraw")));
        assertThat(claimStatus(claim)).isEqualTo("submitted");
    }

    // --- X26: chặn nhau, chiều nào cũng như tin không tồn tại ---

    @Test
    void x26BlockedUsersCannotClaimEitherWay() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        TestUser c = users.c();
        UUID item = items.found(a).insert();
        block(a, b); // A chặn B
        block(c, a); // C chặn A
        for (TestUser blocked : new TestUser[] {b, c}) {
            notFound(call(blocked, get("/api/v1/items/" + item + "/question")));
            notFound(submit(blocked, item, null));
        }
        assertThat(claimsOn(item)).isZero();
    }

    // --- tiện ích ---

    private UUID newClaim(TestUser finder, TestUser claimant) throws Exception {
        return claimId(submit(claimant, items.found(finder).insert(), null));
    }

    private UUID acceptedClaim(TestUser finder, TestUser claimant) throws Exception {
        UUID claim = newClaim(finder, claimant);
        call(finder, post(claimUrl(claim) + "/accept")).andExpect(status().isOk());
        return claim;
    }

    private ResultActions scan(TestUser user, UUID claim, String code) throws Exception {
        return call(user, post(claimUrl(claim) + "/handover").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("code", code))));
    }

    private ResultActions submit(TestUser user, UUID item, UUID lostItemId) throws Exception {
        Map<String, Object> body = new HashMap<>();
        body.put("answer", "Thẻ xe");
        body.put("lostItemId", lostItemId);
        return call(user, post("/api/v1/items/" + item + "/claims").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(body)));
    }

    private UUID claimId(ResultActions created) throws Exception {
        String body = created.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return UUID.fromString(json.readTree(body).get("id").asText());
    }

    private ResultActions reason(TestUser user, UUID claim, String action, String reason) throws Exception {
        return call(user, post(claimUrl(claim) + "/" + action).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("reason", reason))));
    }

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }

    private void block(TestUser blocker, TestUser blocked) {
        jdbc.update("insert into refound.user_blocks (blocker_id, blocked_id) values (?, ?)", blocker.id(), blocked.id());
    }

    private static String claimUrl(UUID claim) {
        return "/api/v1/claims/" + claim;
    }

    private String claimStatus(UUID claim) {
        return jdbc.queryForObject("select status from refound.claims where id = ?", String.class, claim);
    }

    private String itemStatusOf(UUID claim) {
        return jdbc.queryForObject("select i.status from refound.claims c join refound.items i on i.id = c.found_item_id "
                + "where c.id = ?", String.class, claim);
    }

    private int claimsOn(UUID item) {
        return jdbc.queryForObject("select count(*) from refound.claims where found_item_id = ?", Integer.class, item);
    }

    private static void forbidden(ResultActions r) throws Exception {
        r.andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    private static void notFound(ResultActions r) throws Exception {
        r.andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }
}
