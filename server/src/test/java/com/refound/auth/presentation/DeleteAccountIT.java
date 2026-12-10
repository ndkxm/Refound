package com.refound.auth.presentation;

import static com.refound.support.FakeFirebase.IDP;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.support.FakeStorage;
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

/** {@code DELETE /me} (FR-AUTH-04, van-de V16): xác nhận lại bằng Google, ẩn danh hóa, giữ claim cho người kia. */
@IntegrationTest
class DeleteAccountIT {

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
    FakeStorage storage;

    @Test
    void deletingAnonymizesAndRemovesOwnDataButKeepsTheOtherSide() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID mine = items.lost(a).insert();
        UUID foundByB = items.found(b).insert();
        UUID claim = jdbc.queryForObject("""
                insert into refound.claims (found_item_id, claimant_id, finder_id, answer)
                values (?, ?, ?, 'Thẻ xe') returning id
                """, UUID.class, foundByB, a.id(), b.id());
        jdbc.update("insert into refound.chat_messages (claim_id, sender_id, body) values (?, ?, 'Mình là chủ ví')",
                claim, a.id());
        jdbc.update("insert into refound.chat_messages (claim_id, sender_id, body) values (?, ?, 'Gặp ở thư viện nhé')",
                claim, b.id());
        jdbc.update("insert into refound.push_tokens (token, user_id) values (?, ?)", "ExponentPushToken[" + a.id() + "]",
                a.id());
        jdbc.update("insert into refound.notifications (user_id, type) values (?, 'match')", a.id());
        String avatar = "avatars/" + a.id() + ".jpg";
        String photo = "chat/claims/" + claim + "/a.jpg";
        storage.upload(avatar, new byte[] {1}, "image/jpeg");
        storage.upload(photo, new byte[] {1}, "image/jpeg");
        jdbc.update("update refound.users set avatar_path = ? where id = ?", avatar, a.id());
        jdbc.update("insert into refound.chat_messages (claim_id, sender_id, image_path) values (?, ?, ?)",
                claim, a.id(), photo);

        deleteMe(a, googleToken(a)).andExpect(status().isNoContent());

        assertThat(storage.file(avatar)).isNull(); // ảnh đại diện và ảnh chat xóa khỏi Storage sau khi commit
        assertThat(storage.file(photo)).isNull();

        Map<String, Object> user = jdbc.queryForMap(
                "select firebase_uid, display_name, avatar_path, status from refound.users where id = ?", a.id());
        assertThat(user).containsEntry("display_name", "Người dùng đã xóa").containsEntry("status", "deleted")
                .containsEntry("avatar_path", null);
        assertThat((String) user.get("firebase_uid")).startsWith("deleted:").isNotEqualTo(a.firebaseUid());
        assertThat(count("select count(*) from refound.items where id = ? and deleted_at is not null", mine)).isOne();
        assertThat(count("select count(*) from refound.items where id = ? and deleted_at is null", foundByB)).isOne();
        assertThat(count("select count(*) from refound.claims where id = ?", claim)).isOne();
        assertThat(count("select count(*) from refound.chat_messages where sender_id = ?", a.id())).isZero();
        assertThat(count("select count(*) from refound.chat_messages where sender_id = ?", b.id())).isOne();
        assertThat(count("select count(*) from refound.push_tokens where user_id = ?", a.id())).isZero();
        assertThat(count("select count(*) from refound.notifications where user_id = ?", a.id())).isZero();

        // JWT cũ không dùng được nữa (UserStatusFilter chặn status = deleted)
        mvc.perform(get("/api/v1/me").header("Authorization", a.bearer())).andExpect(status().isUnauthorized());
    }

    /**
     * Bàn giao dở (claim {@code accepted}) thì 409 và không đổi gì: xóa mềm tin {@code claimed} làm bên kia không hủy
     * hay hoàn tất được nữa. Chặn cả khi người xóa là người nhặt lẫn người gửi.
     */
    @Test
    void handoverInProgressBlocksDeletionAndChangesNothing() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID item = items.found(a).status("claimed").insert();
        UUID claim = jdbc.queryForObject("""
                insert into refound.claims (found_item_id, claimant_id, finder_id, answer, status)
                values (?, ?, ?, 'Thẻ xe', 'accepted') returning id
                """, UUID.class, item, b.id(), a.id());
        UUID pending = jdbc.queryForObject("""
                insert into refound.claims (found_item_id, claimant_id, finder_id, answer)
                values (?, ?, ?, 'Thẻ xe') returning id
                """, UUID.class, items.found(b).insert(), a.id(), b.id());

        deleteMe(a, googleToken(a)).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_STATE"));
        deleteMe(b, googleToken(b)).andExpect(status().isConflict());

        assertThat(count("select count(*) from refound.users where id in (?, ?) and status = 'active'", a.id(), b.id()))
                .isEqualTo(2);
        assertThat(count("select count(*) from refound.items where id = ? and deleted_at is null", item)).isOne();
        assertThat(count("select count(*) from refound.claims where id = ? and status = 'accepted'", claim)).isOne();
        // rollback cả phần đóng claim chờ
        assertThat(count("select count(*) from refound.claims where id = ? and status = 'submitted'", pending)).isOne();
    }

    /** Claim chờ của người đi bị đóng: claim mình gửi → cancelled, claim trên tin mình nhặt → rejected; bên kia được báo. */
    @Test
    void pendingClaimsAreClosedAndOtherSideNotified() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID mineSent = jdbc.queryForObject("""
                insert into refound.claims (found_item_id, claimant_id, finder_id, answer)
                values (?, ?, ?, 'Thẻ xe') returning id
                """, UUID.class, items.found(b).insert(), a.id(), b.id());
        UUID onMine = jdbc.queryForObject("""
                insert into refound.claims (found_item_id, claimant_id, finder_id, answer)
                values (?, ?, ?, 'Thẻ xe') returning id
                """, UUID.class, items.found(a).insert(), b.id(), a.id());

        deleteMe(a, googleToken(a)).andExpect(status().isNoContent());

        assertThat(count("select count(*) from refound.claims where id = ? and status = 'cancelled'", mineSent)).isOne();
        assertThat(count("select count(*) from refound.claims where id = ? and status = 'rejected'", onMine)).isOne();
        assertThat(count("select count(*) from refound.notifications where user_id = ? and type = 'claim_withdrawn'",
                b.id())).isOne();
        assertThat(count("select count(*) from refound.notifications where user_id = ? and type = 'claim_rejected'",
                b.id())).isOne();
    }

    /** Ảnh tin (kể cả bản che), nhận diện kín và câu hỏi kín đi cùng tài khoản; tin của người khác không bị đụng. */
    @Test
    void itemImagesAndSecretsAreRemoved() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        UUID card = items.found(a).images(1).insert();
        String cover = "items/" + card + "/0_cover.jpg";
        String coverThumb = "items/" + card + "/0_cover_thumb.jpg";
        storage.upload(cover, new byte[] {1}, "image/jpeg");
        storage.upload(coverThumb, new byte[] {1}, "image/jpeg");
        jdbc.update("update refound.item_images set cover_full_path = ?, cover_thumb_path = ? where item_id = ?",
                cover, coverThumb, card);
        jdbc.update("insert into refound.item_identifiers (item_id, suffix_hmac) values (?, ?)", card, new byte[32]);
        UUID others = items.found(b).images(1).insert();

        deleteMe(a, googleToken(a)).andExpect(status().isNoContent());

        assertThat(storage.file("items/" + card + "/0.jpg")).isNull();
        assertThat(storage.file("items/" + card + "/0_thumb.jpg")).isNull();
        assertThat(storage.file(cover)).isNull();
        assertThat(storage.file(coverThumb)).isNull();
        assertThat(count("select count(*) from refound.item_images where item_id = ?", card)).isZero();
        assertThat(count("select count(*) from refound.item_identifiers where item_id = ?", card)).isZero();
        assertThat(count("select count(*) from refound.verification_secrets where item_id = ?", card)).isZero();
        assertThat(storage.file("items/" + others + "/0.jpg")).isNotNull();
        assertThat(count("select count(*) from refound.verification_secrets where item_id = ?", others)).isOne();
    }

    @Test
    void sameGoogleAccountLaterStartsFresh() throws Exception {
        TestUser a = users.a();
        deleteMe(a, googleToken(a)).andExpect(status().isNoContent());

        mvc.perform(post("/api/v1/auth/firebase")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("idToken", googleToken(a)))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isNew").value(true))
                .andExpect(jsonPath("$.user.id").value(not(a.id().toString())));
    }

    /** Truy cập chéo: JWT của A kèm xác nhận Google của B không xóa được A, và càng không đụng tới B. */
    @Test
    void anotherPersonsGoogleTokenIs403AndChangesNothing() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        deleteMe(a, googleToken(b))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
        assertThat(count("select count(*) from refound.users where id in (?, ?) and status = 'active'", a.id(), b.id()))
                .isEqualTo(2);
    }

    /** Xác nhận Google sai không được trả 401: app sẽ hiểu là JWT hết hạn và đăng xuất người dùng. */
    @Test
    void invalidGoogleTokenIs403() throws Exception {
        TestUser a = users.a();
        deleteMe(a, IDP.tokenSignedByOtherKey(IDP.validClaims(a.firebaseUid()))).andExpect(status().isForbidden());
        assertThat(count("select count(*) from refound.users where id = ? and status = 'active'", a.id())).isOne();
    }

    @Test
    void missingGoogleTokenIs400AndNoJwtIs401() throws Exception {
        TestUser a = users.a();
        mvc.perform(delete("/api/v1/me").header("Authorization", a.bearer())
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("idToken"));
        mvc.perform(delete("/api/v1/me").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("idToken", googleToken(a)))))
                .andExpect(status().isUnauthorized());
    }

    private static String googleToken(TestUser user) {
        return IDP.token(IDP.validClaims(user.firebaseUid()));
    }

    private ResultActions deleteMe(TestUser user, String idToken) throws Exception {
        return mvc.perform(delete("/api/v1/me")
                .header("Authorization", user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("idToken", idToken))));
    }

    private int count(String sql, Object... args) {
        return jdbc.queryForObject(sql, Integer.class, args);
    }
}
