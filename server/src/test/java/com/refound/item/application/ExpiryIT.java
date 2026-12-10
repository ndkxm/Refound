package com.refound.item.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.claim.application.ClaimService;
import com.refound.moderation.application.ModerationService;
import com.refound.support.IntegrationTest;
import com.refound.support.TestItems;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Hết hạn tin và claim (BR-07, 05 I8, I8a, C9). Thời điểm "bây giờ" truyền thẳng vào job, mốc hoạt động lùi về quá
 * khứ bằng SQL: tương đương đồng hồ giả mà không phải dựng context riêng.
 */
@IntegrationTest
class ExpiryIT {

    @Autowired
    ItemExpiryJob items;

    @Autowired
    ClaimService claims;

    @Autowired
    ModerationService moderation;

    @Autowired
    TestUsers users;

    @Autowired
    TestItems testItems;

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    @Autowired
    JdbcTemplate jdbc;

    final Instant now = Instant.now();

    @Test
    void itemExpiresAfter30DaysAndPendingClaimIsCancelled() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID old = testItems.found(a).insert();
        UUID recent = testItems.found(a).insert();
        UUID claim = submit(b, old);
        idleSince(old, 31);
        idleSince(recent, 29);

        items.expire(now);

        assertThat(itemStatus(old)).isEqualTo("expired");
        assertThat(itemStatus(recent)).isEqualTo("open");
        assertThat(claimStatus(claim)).isEqualTo("cancelled");
        assertThat(notifications(a, "item_expired", old)).isEqualTo(1);
        assertThat(notifications(b, "claim_expired", claim)).isEqualTo(1);
    }

    @Test
    void warnsOnceThreeDaysBeforeAndAgainAfterNewActivity() {
        TestUser a = users.a();
        UUID item = testItems.lost(a).insert();
        UUID fresh = testItems.lost(a).insert();
        idleSince(item, 28);
        idleSince(fresh, 26);

        items.warn(now);
        items.warn(now);
        assertThat(notifications(a, "item_expiring", item)).isEqualTo(1);
        assertThat(notifications(a, "item_expiring", fresh)).isZero();

        jdbc.update("update refound.items set last_activity_at = now(), expiry_warned_at = null where id = ?", item);
        idleSince(item, 28); // hoạt động lại rồi lại im lặng: được báo lần nữa
        items.warn(now);
        assertThat(notifications(a, "item_expiring", item)).isEqualTo(2);
    }

    @Test
    void acceptedClaimExpiresAfter7DaysWithoutActivityAndReopensItem() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = testItems.found(a).insert();
        UUID claim = submit(b, item);
        call(a, "/api/v1/claims/" + claim + "/accept");
        UUID chatty = submit(b, testItems.found(a).insert());
        call(a, "/api/v1/claims/" + chatty + "/accept");
        jdbc.update("update refound.claims set updated_at = ? where id in (?, ?)", ago(8), claim, chatty);
        jdbc.update("insert into refound.chat_messages (claim_id, sender_id, body, created_at) values (?, ?, ?, ?)",
                chatty, b.id(), "Mai mình qua lấy nhé", ago(2));

        claims.expireStale(now);

        assertThat(claimStatus(claim)).isEqualTo("cancelled");
        assertThat(itemStatus(item)).isEqualTo("open");
        assertThat(notifications(a, "claim_expired", claim)).isEqualTo(1);
        assertThat(notifications(b, "claim_expired", claim)).isEqualTo(1);
        assertThat(claimStatus(chatty)).isEqualTo("accepted"); // có tin nhắn 2 ngày trước
    }

    /**
     * Dữ liệu cũ: người nhặt xóa tài khoản khi đang bàn giao (trước khi bị chặn), tin {@code claimed} bị xóa mềm.
     * Claim đó vẫn tự hủy, và không kéo cả lô rollback làm claim khác không bao giờ hết hạn.
     */
    @Test
    void acceptedClaimOnDeletedItemStillExpiresWithoutBlockingOthers() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID orphanItem = testItems.found(a).insert();
        UUID orphan = submit(b, orphanItem);
        call(a, "/api/v1/claims/" + orphan + "/accept");
        jdbc.update("update refound.items set deleted_at = now() where id = ?", orphanItem);
        UUID item = testItems.found(a).insert();
        UUID other = submit(b, item);
        call(a, "/api/v1/claims/" + other + "/accept");
        jdbc.update("update refound.claims set updated_at = ? where id in (?, ?)", ago(8), orphan, other);

        assertThat(claims.expireStale(now)).isEqualTo(2);

        assertThat(claimStatus(orphan)).isEqualTo("cancelled");
        assertThat(claimStatus(other)).isEqualTo("cancelled");
        assertThat(itemStatus(item)).isEqualTo("open");
    }

    /** Cùng dữ liệu cũ: bên còn lại hủy được ngay, không phải chờ 7 ngày. */
    @Test
    void acceptedClaimOnDeletedItemCanBeCancelled() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = testItems.found(a).insert();
        UUID claim = submit(b, item);
        call(a, "/api/v1/claims/" + claim + "/accept");
        jdbc.update("update refound.items set deleted_at = now() where id = ?", item);

        mvc.perform(post("/api/v1/claims/" + claim + "/cancel").header("Authorization", b.bearer())
                .contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"Người nhặt đã rời đi\"}"))
                .andExpect(status().isOk());
        assertThat(claimStatus(claim)).isEqualTo("cancelled");
    }

    @Test
    void itemBackToOpenAfterLongPauseDoesNotExpireAtOnce() throws Exception {
        TestUser a = users.a();
        UUID released = testItems.found(a).insert();
        UUID claim = submit(users.b(), released);
        call(a, "/api/v1/claims/" + claim + "/accept");
        idleSince(released, 40);
        mvc.perform(post("/api/v1/claims/" + claim + "/cancel").header("Authorization", a.bearer())
                .contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"Không đến\"}"))
                .andExpect(status().isOk());

        UUID restored = testItems.found(a).insert();
        jdbc.update("update refound.items set status = 'under_review' where id = ?", restored);
        idleSince(restored, 40);
        moderation.restore(restored);

        items.expire(now);

        // tin vừa mở lại được tính là có hoạt động: còn đủ 30 ngày và được báo trước khi hết hạn
        assertThat(itemStatus(released)).isEqualTo("open");
        assertThat(itemStatus(restored)).isEqualTo("open");
    }

    // --- tiện ích ---

    private OffsetDateTime ago(int days) {
        return now.minus(days, ChronoUnit.DAYS).atOffset(ZoneOffset.UTC);
    }

    private void idleSince(UUID item, int days) {
        jdbc.update("update refound.items set last_activity_at = ? where id = ?", ago(days), item);
    }

    private UUID submit(TestUser user, UUID item) throws Exception {
        String body = mvc.perform(post("/api/v1/items/" + item + "/claims").header("Authorization", user.bearer())
                .contentType(MediaType.APPLICATION_JSON).content("{\"answer\":\"Thẻ xe\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return UUID.fromString(json.readTree(body).get("id").asText());
    }

    private void call(TestUser user, String path) throws Exception {
        mvc.perform(post(path).header("Authorization", user.bearer())).andExpect(status().isOk());
    }

    private String itemStatus(UUID id) {
        return jdbc.queryForObject("select status from refound.items where id = ?", String.class, id);
    }

    private String claimStatus(UUID id) {
        return jdbc.queryForObject("select status from refound.claims where id = ?", String.class, id);
    }

    private int notifications(TestUser user, String type, UUID target) {
        return jdbc.queryForObject("""
                select count(*) from refound.notifications where user_id = ? and type = ? and payload->>'id' = ?
                """, Integer.class, user.id(), type, target.toString());
    }
}
