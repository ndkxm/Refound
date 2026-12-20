package com.refound.matching.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.refound.item.application.ItemService;
import com.refound.item.domain.ItemAction;
import com.refound.matching.infrastructure.EmbeddingRepository;
import com.refound.support.FakeEmbeddingClient;
import com.refound.support.IntegrationTest;
import com.refound.support.TestItems;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Đối chiếu nền (04 §4.4) và màn "Món có thể khớp" (06). A mất đồ, B nhặt được, cùng chỗ cùng giờ cùng danh mục.
 * Vector ghi thẳng vào DB để điểm không phụ thuộc Gemini giả, trừ ca đi qua job embedding.
 */
@IntegrationTest
class MatchIT {

    @Autowired
    MatchService matcher;

    @Autowired
    EmbeddingJob job;

    @Autowired
    FakeEmbeddingClient gemini;

    @Autowired
    TestUsers users;

    @Autowired
    TestItems items;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    MockMvc mvc;

    @Autowired
    ItemService itemService;

    @Autowired
    TransactionTemplate tx;

    @BeforeEach
    void isolate() {
        jdbc.update("update refound.items set next_embed_at = 'infinity' where embedding_status = 'pending'");
        gemini.reset();
    }

    @Test
    void strongPairIsStoredAndBothAuthorsNotifiedOnce() {
        TestUser a = users.a();
        TestUser b = users.b();
        Pair p = pair(a, b);
        embed(p.lost, FakeEmbeddingClient.axis(0));
        embed(p.found, FakeEmbeddingClient.axis(0));

        matcher.matchItem(p.found);
        matcher.matchItem(p.lost); // chấm lại không báo lần hai

        assertThat(score(p)).isGreaterThanOrEqualTo(0.65);
        assertThat(notified(a)).isEqualTo(1);
        assertThat(notifications(b, "match_found_finder")).isEqualTo(1);
        assertThat(notified(b)).isZero();
        assertThat(payloadId(b, "match_found_finder")).isEqualTo(p.found); // mở "Món có thể khớp" của tin nhặt
    }

    /** Tin đăng trước đã có vector, chưa có đối ứng; tin đăng sau embed xong thì cả hai chủ tin được báo. */
    @Test
    void laterPostNotifiesBothWhicheverCameFirst() {
        for (boolean lostFirst : new boolean[] {true, false}) {
            TestUser a = users.a();
            TestUser b = users.b();
            Pair p = pair(a, b);
            UUID first = lostFirst ? p.lost : p.found;
            UUID second = lostFirst ? p.found : p.lost;
            embed(first, FakeEmbeddingClient.axis(0));
            matcher.matchItem(first); // tin kia chưa embed: chưa có cặp
            assertThat(score(p)).isNull();

            embed(second, FakeEmbeddingClient.axis(0));
            matcher.matchItem(second);

            assertThat(notified(a)).as("lostFirst=%s", lostFirst).isEqualTo(1);
            assertThat(notifications(b, "match_found_finder")).as("lostFirst=%s", lostFirst).isEqualTo(1);
        }
    }

    /** Cùng danh mục, cùng chỗ, cùng giờ nhưng nội dung khác (cos 0,87, s_v 0,467): S ≈ 0,73 nên lưu, nhưng không báo ai. */
    @Test
    void sameCategoryPlaceTimeWithDifferentContentIsStoredButNotNotified() {
        TestUser a = users.a();
        TestUser b = users.b();
        Pair p = pair(a, b);
        embed(p.lost, FakeEmbeddingClient.axis(0));
        embed(p.found, FakeEmbeddingClient.withCosine(0.87, 1));

        matcher.matchItem(p.found);

        assertThat(score(p)).isGreaterThanOrEqualTo(0.65);
        assertThat(notified(a)).isZero();
        assertThat(notifications(b, "match_found_finder")).isZero();
    }

    @Test
    void pairSurvivesWhileOtherItemIsTemporarilyClosedAndIsNotNotifiedTwice() {
        TestUser a = users.a();
        TestUser b = users.b();
        Pair p = pair(a, b);
        embed(p.lost, FakeEmbeddingClient.axis(0));
        embed(p.found, FakeEmbeddingClient.axis(0));
        matcher.matchItem(p.found);

        // tin nhặt đang được hẹn trả (claimed) đúng lúc tin mất được chấm lại
        jdbc.update("update refound.items set status = 'claimed' where id = ?", p.found);
        matcher.matchItem(p.lost);
        assertThat(score(p)).isNotNull();

        jdbc.update("update refound.items set status = 'open' where id = ?", p.found); // claim bị hủy
        matcher.matchItem(p.found);
        assertThat(notified(a)).isEqualTo(1);
    }

    /**
     * Tin nhặt đang khóa (claimed, under_review, expired) lúc tin mất được đăng nên không được chấm. Mở lại bằng đường
     * thật (claim bị trả, admin khôi phục, gia hạn) thì phải chấm lại ngay và báo chủ tin mất, không chờ ai gọi tay.
     */
    @Test
    void reopenedItemIsMatchedAgainstItemsPostedWhileItWasLocked() throws Exception {
        for (String locked : new String[] {"claimed", "under_review", "expired"}) {
            TestUser a = users.a();
            TestUser b = users.b();
            Pair p = pair(a, b);
            embed(p.found, FakeEmbeddingClient.axis(0));
            jdbc.update("update refound.items set status = ? where id = ?", locked, p.found);
            embed(p.lost, FakeEmbeddingClient.axis(0));
            matcher.matchItem(p.lost);
            assertThat(score(p)).as(locked).isNull();

            switch (locked) {
                case "claimed" -> tx.executeWithoutResult(s -> itemService.applyClaimEvent(p.found, ItemAction.CLAIM_RELEASED));
                case "under_review" -> tx.executeWithoutResult(s -> itemService.applyModeration(p.found, ItemAction.RESTORE));
                default -> call(b, post("/api/v1/items/" + p.found + "/renew")).andExpect(status().isOk());
            }

            assertThat(score(p)).as(locked).isNotNull();
            assertThat(notified(a)).as(locked).isEqualTo(1);
        }
    }

    @Test
    void weakPairIsNotStoredAndStalePairIsRemoved() {
        TestUser a = users.a();
        TestUser b = users.b();
        Pair p = pair(a, b);
        embed(p.lost, FakeEmbeddingClient.axis(0));
        embed(p.found, FakeEmbeddingClient.axis(0));
        matcher.matchItem(p.found);
        assertThat(score(p)).isNotNull();

        // tin mất sửa mô tả, vector mới vuông góc, khác danh mục: điểm < 0,50
        jdbc.update("delete from refound.item_embeddings where item_id = ?", p.lost);
        jdbc.update("update refound.items set category = 'phone' where id = ?", p.lost);
        embed(p.lost, FakeEmbeddingClient.axis(1));
        matcher.matchItem(p.lost);
        assertThat(score(p)).isNull();
    }

    @Test
    void embeddingJobRunsMatchingAfterSavingVectors() {
        TestUser a = users.a();
        TestUser b = users.b();
        double[] spot = TestItems.randomSpot();
        // cùng mô tả, không ảnh → cùng chữ gửi Gemini giả → cùng vector
        UUID lost = items.lost(a).at(spot[0], spot[1]).insert();
        UUID found = items.found(b).at(spot[0], spot[1]).images(0).insert();
        jdbc.update("update refound.items set next_embed_at = now() where id in (?, ?)", lost, found);

        job.runOnce();

        assertThat(score(new Pair(lost, found))).isGreaterThanOrEqualTo(0.65);
    }

    @Test
    void bothAuthorsSeeTheMatchAndEitherCanDismiss() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        Pair p = matched(a, b);

        call(a, get("/api/v1/items/" + p.lost + "/matches")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].otherItem.id").value(p.found.toString()))
                .andExpect(jsonPath("$[0].source").value("auto"))
                .andExpect(jsonPath("$[0].reasons[0]").value("Ảnh/mô tả rất giống"));
        String matchId = jdbc.queryForObject("select id::text from refound.match_candidates where lost_item_id = ?",
                String.class, p.lost);
        call(b, get("/api/v1/items/" + p.found + "/matches"))
                .andExpect(jsonPath("$[0].otherItem.id").value(p.lost.toString()));

        call(b, post("/api/v1/matches/" + matchId + "/dismiss")).andExpect(status().isNoContent());
        call(a, get("/api/v1/items/" + p.lost + "/matches")).andExpect(jsonPath("$.length()").value(0));
    }

    // --- X7, X25 ---

    @Test
    void x7StrangerCannotListOrDismiss() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        TestUser c = users.c();
        Pair p = matched(a, b);
        String matchId = jdbc.queryForObject("select id::text from refound.match_candidates where lost_item_id = ?",
                String.class, p.lost);

        call(c, get("/api/v1/items/" + p.lost + "/matches")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        call(b, get("/api/v1/items/" + p.lost + "/matches")).andExpect(status().isNotFound()); // tin của A
        call(c, post("/api/v1/matches/" + matchId + "/dismiss")).andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("select status from refound.match_candidates where id = ?::uuid", String.class,
                matchId)).isEqualTo("active");
    }

    @Test
    void x25BlockHidesMatchAndStopsNewOnes() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        Pair p = matched(a, b);
        jdbc.update("insert into refound.user_blocks (blocker_id, blocked_id) values (?, ?)", a.id(), b.id());

        call(a, get("/api/v1/items/" + p.lost + "/matches")).andExpect(jsonPath("$.length()").value(0));
        call(b, get("/api/v1/items/" + p.found + "/matches")).andExpect(jsonPath("$.length()").value(0));

        Pair q = pair(a, b);
        embed(q.lost, FakeEmbeddingClient.axis(0));
        embed(q.found, FakeEmbeddingClient.axis(0));
        matcher.matchItem(q.found);
        assertThat(score(q)).isNull();
    }

    // --- FR-MATCH-06, X8 ---

    /** Không cần vector (Gemini hỏng vẫn chạy, 09 kịch bản dự phòng); báo chủ tin mất một lần. */
    @Test
    void finderReportIsStoredRegardlessOfScoreAndNotifiesOnce() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID lost = items.lost(a).insert();
        UUID found = items.found(b).category("phone").insert(); // chỗ khác, danh mục khác: điểm thấp

        String first = report(b, lost, found).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String again = report(b, lost, found).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        assertThat(again).isEqualTo(first);
        assertThat(notifications(a, "found_reported")).isEqualTo(1);
        call(a, get("/api/v1/items/" + lost + "/matches"))
                .andExpect(jsonPath("$[0].otherItem.id").value(found.toString()))
                .andExpect(jsonPath("$[0].source").value("finder_report"));
    }

    @Test
    void x8CannotAttachSomeoneElsesFoundItem() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID lost = items.lost(a).insert();
        UUID foundOfC = items.found(users.c()).insert();

        report(b, lost, foundOfC).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
        assertThat(notifications(a, "found_reported")).isZero();
        assertThat(jdbc.queryForObject("select count(*) from refound.match_candidates where lost_item_id = ?",
                Integer.class, lost)).isZero();
    }

    @Test
    void reportOnBlockedOrOwnLostItemIsRefused() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID lost = items.lost(a).insert();
        UUID found = items.found(b).insert();
        report(a, lost, items.found(a).insert()).andExpect(status().isForbidden());

        jdbc.update("insert into refound.user_blocks (blocker_id, blocked_id) values (?, ?)", a.id(), b.id());
        report(b, lost, found).andExpect(status().isNotFound());
        assertThat(notifications(a, "found_reported")).isZero();
    }

    // --- tiện ích ---

    private ResultActions report(TestUser user, UUID lost, UUID found) throws Exception {
        return call(user, post("/api/v1/items/" + lost + "/found-reports")
                .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                .content("{\"foundItemId\":\"" + found + "\"}"));
    }

    private int notifications(TestUser user, String type) {
        return jdbc.queryForObject("select count(*) from refound.notifications where user_id = ? and type = ?",
                Integer.class, user.id(), type);
    }

    private UUID payloadId(TestUser user, String type) {
        return jdbc.queryForObject("select (payload->>'id')::uuid from refound.notifications where user_id = ? and type = ?",
                UUID.class, user.id(), type);
    }

    record Pair(UUID lost, UUID found) {}

    /** Tin mất của {@code loser} và tin nhặt của {@code finder} cùng chỗ, nhặt 1 giờ sau khi mất, cùng danh mục. */
    private Pair pair(TestUser loser, TestUser finder) {
        double[] spot = TestItems.randomSpot();
        Instant lostAt = Instant.now().minus(3, ChronoUnit.HOURS);
        UUID lost = items.lost(loser).at(spot[0], spot[1]).happenedAt(lostAt).insert();
        UUID found = items.found(finder).at(spot[0], spot[1]).happenedAt(lostAt.plus(1, ChronoUnit.HOURS)).insert();
        jdbc.update("update refound.items set next_embed_at = 'infinity' where id in (?, ?)", lost, found);
        return new Pair(lost, found);
    }

    private Pair matched(TestUser loser, TestUser finder) {
        Pair p = pair(loser, finder);
        embed(p.lost, FakeEmbeddingClient.axis(0));
        embed(p.found, FakeEmbeddingClient.axis(0));
        matcher.matchItem(p.found);
        return p;
    }

    private void embed(UUID item, float[] vector) {
        jdbc.update("""
                insert into refound.item_embeddings (item_id, source, model, embedding)
                values (?, 'text', ?, cast(? as vector))
                """, item, FakeEmbeddingClient.MODEL, EmbeddingRepository.literal(vector));
        jdbc.update("update refound.items set embedding_status = 'done' where id = ?", item);
    }

    private Double score(Pair p) {
        return jdbc.query("select score from refound.match_candidates where lost_item_id = ? and found_item_id = ?",
                (rs, i) -> rs.getDouble(1), p.lost, p.found).stream().findFirst().orElse(null);
    }

    private int notified(TestUser user) {
        return jdbc.queryForObject("select count(*) from refound.notifications where user_id = ? and type = 'match_found'",
                Integer.class, user.id());
    }

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }
}
