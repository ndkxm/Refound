package com.refound.chat.presentation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.support.FakePushClient;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * Chat (FR-CLAIM-03): A nhặt được, B là chủ. Truy cập chéo X14, X15 ở {@link ChatAccessTest}.
 */
@IntegrationTest
class ChatIT {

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

    @Autowired
    FakePushClient push;

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x00};

    @Test
    void bothPartiesChatAfterAcceptAndCanReadAfterCompletion() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String claim = acceptedClaim(a, b);

        long first = json.readTree(send(b, claim, "  Chiều nay 5 giờ ở thư viện nhé ")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.mine").value(true))
                .andExpect(jsonPath("$.body").value("Chiều nay 5 giờ ở thư viện nhé"))
                .andReturn().getResponse().getContentAsString()).get("id").asLong();
        send(b, claim, "Mình mặc áo xanh").andExpect(status().isCreated());
        send(a, claim, "Ok bạn").andExpect(status().isCreated());

        call(a, get("/api/v1/claims/" + claim + "/messages")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].mine").value(false))
                .andExpect(jsonPath("$[2].mine").value(true));
        call(b, get("/api/v1/claims/" + claim + "/messages?after=" + first))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].body").value("Mình mặc áo xanh"));

        // hai tin của B khi A chưa đọc thông báo: chỉ một thông báo chat
        assertThat(chatNotifications(a)).isEqualTo(1);
        assertThat(chatNotifications(b)).isEqualTo(1);

        call(a, post("/api/v1/claims/" + claim + "/manual-complete").contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Đã trả tận tay ở thư viện\"}")).andExpect(status().isOk());
        call(b, get("/api/v1/claims/" + claim + "/messages")).andExpect(jsonPath("$.length()").value(3));
    }

    /** Mỗi tin một push có tên người gửi, không có nội dung; hộp thư vẫn chỉ một dòng cho mỗi cuộc. */
    @Test
    void everyMessagePushesSenderNameWithoutContent() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String token = registerToken(a);
        String senderToken = registerToken(b);
        jdbc.update("update refound.users set display_name = 'Minh Anh' where id = ?", b.id());
        String claim = acceptedClaim(a, b);

        send(b, claim, "Mã tủ là 4821").andExpect(status().isCreated());
        send(b, claim, "Bạn tới chưa").andExpect(status().isCreated());

        assertThat(push.chatTo(token)).hasSize(2).allSatisfy(p -> {
            assertThat(p.title()).isEqualTo("Tin nhắn mới từ Minh Anh");
            assertThat(p.body()).doesNotContain("4821", "tới chưa");
            assertThat(p.data()).containsEntry("type", "chat_message").containsEntry("id", claim)
                    .containsEntry("notificationId", chatNotificationId(a));
            assertThat(p.chatTag()).isEqualTo("chat_message-" + claim);
        });
        assertThat(push.chatTo(senderToken)).isEmpty();
        assertThat(chatNotifications(a)).isEqualTo(1);

        call(a, put("/api/v1/me/notification-prefs").contentType(MediaType.APPLICATION_JSON)
                .content("{\"match\":true,\"claim\":true,\"chat\":false,\"expiry\":true}")).andExpect(status().isOk());
        send(b, claim, "Tin thứ ba").andExpect(status().isCreated());
        assertThat(push.chatTo(token)).hasSize(2);
    }

    @Test
    void bodyMustBe1To1000Characters() throws Exception {
        TestUser a = users.a();
        String claim = acceptedClaim(a, users.b());
        send(a, claim, "   ").andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("body"));
        send(a, claim, "x".repeat(1001)).andExpect(status().isBadRequest());
        send(a, claim, "x".repeat(1000)).andExpect(status().isCreated());
    }

    @Test
    void imageAndLocationMessages() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String claim = acceptedClaim(a, b);

        String url = json.readTree(call(b, multipart("/api/v1/claims/" + claim + "/messages/image")
                .file(new MockMultipartFile("image", "a.jpg", "image/jpeg", JPEG)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.body").doesNotExist())
                .andReturn().getResponse().getContentAsString()).get("imageUrl").asText();
        String path = url.replace("https://storage.test/", "");
        assertThat(path).startsWith("chat/claims/" + claim + "/");
        assertThat(storage.file(path)).isEqualTo(JPEG);

        call(a, post("/api/v1/claims/" + claim + "/messages").contentType(MediaType.APPLICATION_JSON)
                .content("{\"location\":{\"lat\":10.87,\"lng\":106.8}}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.location.lat").value(10.87));

        call(a, get("/api/v1/claims/" + claim + "/messages")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].imageUrl").value(url))
                .andExpect(jsonPath("$[0].mine").value(false))
                .andExpect(jsonPath("$[1].location.lng").value(106.8))
                .andExpect(jsonPath("$[1].body").doesNotExist());
    }

    @Test
    void rejectsNonJpegAndBadLocation() throws Exception {
        TestUser a = users.a();
        String claim = acceptedClaim(a, users.b());
        call(a, multipart("/api/v1/claims/" + claim + "/messages/image")
                .file(new MockMultipartFile("image", "a.png", "image/png", new byte[] {(byte) 0x89, 'P', 'N', 'G'})))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("image"));
        for (String bad : new String[] {"{\"location\":{\"lat\":91,\"lng\":0}}", "{\"location\":{\"lat\":10}}",
                "{\"body\":\"x\",\"location\":{\"lat\":10,\"lng\":106}}"}) {
            call(a, post("/api/v1/claims/" + claim + "/messages").contentType(MediaType.APPLICATION_JSON).content(bad))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("location"));
        }
    }

    @Test
    void messageCountsAsItemActivity() throws Exception {
        TestUser a = users.a();
        String claim = acceptedClaim(a, users.b());
        jdbc.update("""
                update refound.items set last_activity_at = now() - interval '20 days', expiry_warned_at = now()
                where id = (select found_item_id from refound.claims where id = ?::uuid)
                """, claim);

        send(a, claim, "Mai mình mang tới").andExpect(status().isCreated());

        Boolean fresh = jdbc.queryForObject("""
                select i.last_activity_at > now() - interval '1 minute' and i.expiry_warned_at is null
                from refound.items i join refound.claims c on c.found_item_id = i.id where c.id = ?::uuid
                """, Boolean.class, claim);
        assertThat(fresh).isTrue(); // 05 §5.1: tin nhắn trong claim là hoạt động của tin
    }

    // --- tiện ích ---

    private String acceptedClaim(TestUser finder, TestUser owner) throws Exception {
        String claim = json.readTree(call(owner, post("/api/v1/items/" + items.found(finder).insert() + "/claims")
                .contentType(MediaType.APPLICATION_JSON).content("{\"answer\":\"Thẻ xe\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asText();
        call(finder, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isOk());
        return claim;
    }

    private ResultActions send(TestUser user, String claim, String body) throws Exception {
        return call(user, post("/api/v1/claims/" + claim + "/messages").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("body", body))));
    }

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }

    private String registerToken(TestUser user) throws Exception {
        String token = "ExpoPushToken[" + UUID.randomUUID().toString().replace("-", "") + "]";
        call(user, put("/api/v1/me/push-token").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + token + "\"}")).andExpect(status().isNoContent());
        return token;
    }

    private long chatNotificationId(TestUser user) {
        return jdbc.queryForObject("select id from refound.notifications where user_id = ? and type = 'chat_message'",
                Long.class, user.id());
    }

    private int chatNotifications(TestUser user) {
        return jdbc.queryForObject(
                "select count(*) from refound.notifications where user_id = ? and type = 'chat_message'",
                Integer.class, user.id());
    }
}
