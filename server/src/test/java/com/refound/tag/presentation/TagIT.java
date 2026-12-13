package com.refound.tag.presentation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.auth.infrastructure.UserRepository;
import com.refound.support.FakePushClient;
import com.refound.support.FakeStorage;
import com.refound.support.IntegrationTest;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import com.refound.tag.domain.TagRules;
import java.time.Instant;
import java.util.HashMap;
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

/** Luồng nhãn QR (FR-TAG-01): tạo, quét, thông báo cho chủ, giới hạn quét lại, xóa. */
@IntegrationTest
class TagIT {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    @Autowired
    TestUsers users;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    UserRepository userRepository;

    @Autowired
    FakeStorage storage;

    @Autowired
    FakePushClient push;

    @Test
    void scanNotifiesOwnerWithMessageAndLocation() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        JsonNode tag = create(a, "Ví đen").andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").isString()).andExpect(jsonPath("$.scanCount").value(0))
                .andReturn().getResponse().getContentAsString().transform(this::tree);
        String id = tag.get("id").asText();
        assertThat(tag.get("code").asText()).hasSize(16);

        long scanId = tree(scan(b, tag.get("code").asText(), "Ở thư viện tầng 2",
                Map.of("lat", 10.8703, "lng", 106.8031)).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("scanId").asLong();

        call(a, get("/api/v1/tags/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.scans.length()").value(1))
                .andExpect(jsonPath("$.scans[0].id").value(scanId))
                .andExpect(jsonPath("$.scans[0].message").value("Ở thư viện tầng 2"))
                .andExpect(jsonPath("$.scans[0].location.lat").value(10.8703))
                .andExpect(jsonPath("$.scans[0].location.lng").value(106.8031));
        call(a, get("/api/v1/tags")).andExpect(jsonPath("$[0].scanCount").value(1))
                .andExpect(jsonPath("$[0].lastScanAt").isString());
        assertThat(jdbc.queryForObject("""
                select count(*) from refound.notifications
                where user_id = ? and type = 'tag_scanned' and payload->>'screen' = 'tag' and payload->>'id' = ?
                """, Integer.class, a.id(), id)).isEqualTo(1);
    }

    @Test
    void scanOpensChatBetweenScannerAndOwner() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String code = tree(create(a, "Ví đen").andReturn().getResponse().getContentAsString()).get("code").asText();
        long scanId = tree(scan(b, code, "Mình nhặt được ở căn tin", null).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("scanId").asLong();
        String chat = "/api/v1/tags/scans/" + scanId + "/messages";

        // Lời nhắn lúc quét là tin đầu tiên.
        call(a, get(chat)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].body").value("Mình nhặt được ở căn tin"))
                .andExpect(jsonPath("$[0].mine").value(false));

        send(a, chat, "Cảm ơn bạn, 5h mình qua lấy nhé").andExpect(status().isCreated())
                .andExpect(jsonPath("$.mine").value(true));
        send(a, chat, "Bạn còn ở đó không?").andExpect(status().isCreated());
        call(b, get(chat)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].mine").value(true))
                .andExpect(jsonPath("$[1].body").value("Cảm ơn bạn, 5h mình qua lấy nhé"))
                .andExpect(jsonPath("$[1].mine").value(false));

        // Hai tin liền nhau chỉ tạo một thông báo chưa đọc cho bên kia.
        assertThat(jdbc.queryForObject("""
                select count(*) from refound.notifications
                where user_id = ? and type = 'tag_message' and payload->>'screen' = 'tag-chat' and payload->>'id' = ?
                """, Integer.class, b.id(), Long.toString(scanId))).isEqualTo(1);
        send(b, chat, " ").andExpect(status().isBadRequest());
    }

    /** Chat nhãn QR ẩn danh: mỗi tin một push nhưng không có tên người gửi, tên nhãn hay nội dung. */
    @Test
    void tagChatPushNeverNamesTheSender() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        jdbc.update("update refound.users set display_name = 'Minh Anh' where id = ?", a.id());
        String token = "ExpoPushToken[" + UUID.randomUUID().toString().replace("-", "") + "]";
        call(b, put("/api/v1/me/push-token").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + token + "\"}")).andExpect(status().isNoContent());
        String code = tree(create(a, "Ví đen").andReturn().getResponse().getContentAsString()).get("code").asText();
        long scanId = tree(scan(b, code, "Mình nhặt được", null).andReturn().getResponse().getContentAsString())
                .get("scanId").asLong();

        String chat = "/api/v1/tags/scans/" + scanId + "/messages";
        send(a, chat, "Cảm ơn bạn").andExpect(status().isCreated());
        send(a, chat, "5h mình qua").andExpect(status().isCreated());

        assertThat(push.chatTo(token)).hasSize(2).allSatisfy(p -> {
            assertThat(p.title() + p.body()).doesNotContain("Minh Anh", "Ví đen", "Cảm ơn bạn", "5h mình qua");
            assertThat(p.data()).containsEntry("screen", "tag-chat").containsEntry("id", Long.toString(scanId));
            assertThat(p.chatTag()).isEqualTo("tag_message-" + scanId);
        });
    }

    /**
     * Chủ không biết người quét là ai nên không chặn được: người quét gửi tối đa 5 tin khi chủ chưa trả lời, gộp cả
     * lời nhắn lúc quét lại; chủ trả lời thì đếm lại từ đầu. Chủ nhắn không bị giới hạn.
     */
    @Test
    void scannerCannotFloodOwnerWithoutReply() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String code = tree(create(a, "Balo").andReturn().getResponse().getContentAsString()).get("code").asText();
        long scanId = tree(scan(b, code, "Tin 1", null).andReturn().getResponse().getContentAsString())
                .get("scanId").asLong();
        String chat = "/api/v1/tags/scans/" + scanId + "/messages";
        for (int i = 2; i <= 5; i++) {
            send(b, chat, "Tin " + i).andExpect(status().isCreated());
        }
        send(b, chat, "Tin 6").andExpect(status().isTooManyRequests()).andExpect(jsonPath("$.code").value("RATE_LIMITED"));

        // quét lại sau 10 phút cũng tính vào cùng số tin chưa được trả lời
        jdbc.update("update refound.tag_scans set created_at = ? where scanner_id = ?",
                java.sql.Timestamp.from(Instant.now().minus(TagRules.RESCAN_WINDOW).minusSeconds(5)), b.id());
        scan(b, code, "Quét lại", null).andExpect(status().isTooManyRequests());

        send(a, chat, "Mình đây").andExpect(status().isCreated());
        send(a, chat, "Bạn để ở đâu?").andExpect(status().isCreated());
        send(b, chat, "Ở căn tin").andExpect(status().isCreated());
        assertThat(jdbc.queryForObject("select count(*) from refound.chat_messages where scan_id = ?", Integer.class,
                scanId)).isEqualTo(8);
    }

    @Test
    void deletingTagClosesItsChats() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        JsonNode tag = tree(create(a, "Thẻ xe").andReturn().getResponse().getContentAsString());
        long scanId = tree(scan(b, tag.get("code").asText(), "Ở bãi xe", null).andReturn().getResponse()
                .getContentAsString()).get("scanId").asLong();

        call(a, delete("/api/v1/tags/" + tag.get("id").asText())).andExpect(status().isNoContent());

        send(b, "/api/v1/tags/scans/" + scanId + "/messages", "Còn đó không?").andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("select count(*) from refound.chat_messages where scan_id = ?", Integer.class,
                scanId)).isZero();
    }

    @Test
    void locationIsOptional() throws Exception {
        TestUser a = users.a();
        JsonNode tag = tree(create(a, "Chìa khóa").andReturn().getResponse().getContentAsString());
        scan(users.b(), tag.get("code").asText(), "Để ở căn tin", null).andExpect(status().isCreated());
        call(a, get("/api/v1/tags/" + tag.get("id").asText()))
                .andExpect(jsonPath("$.scans[0].location").doesNotExist());
    }

    @Test
    void rescanSameTagIsRateLimitedPerScanner() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String code = tree(create(a, "Áo khoác").andReturn().getResponse().getContentAsString()).get("code").asText();

        scan(b, code, "Lần 1", null).andExpect(status().isCreated());
        scan(b, code, "Lần 2", null).andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"))
                .andExpect(jsonPath("$.retryAfterSeconds").isNumber());
        scan(users.c(), code, "Người khác thì được", null).andExpect(status().isCreated());

        // Lần quét đầu của B lùi về quá 10 phút: B quét lại được.
        jdbc.update("update refound.tag_scans set created_at = ? where scanner_id = ?",
                java.sql.Timestamp.from(Instant.now().minus(TagRules.RESCAN_WINDOW).minusSeconds(5)), b.id());
        scan(b, code, "Lần 3", null).andExpect(status().isCreated());
    }

    @Test
    void rejectsOwnUnknownAndInvalidScans() throws Exception {
        TestUser a = users.a();
        String code = tree(create(a, "Bình nước").andReturn().getResponse().getContentAsString()).get("code").asText();

        scan(a, code, "Của mình", null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATE"));
        scan(users.b(), "AAAAAAAAAAAAAAAA", "Mã không có", null).andExpect(status().isNotFound());
        scan(users.b(), "https://evil.example/x", "QR lạ", null).andExpect(status().isNotFound());
        scan(users.b(), code, "   ", null).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("message"));
        scan(users.b(), code, "Vị trí sai", Map.of("lat", 95, "lng", 0)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("location"));
    }

    @Test
    void deletedTagCannotBeScanned() throws Exception {
        TestUser a = users.a();
        JsonNode tag = tree(create(a, "Thẻ xe").andReturn().getResponse().getContentAsString());
        scan(users.b(), tag.get("code").asText(), "Trước khi xóa", null).andExpect(status().isCreated());

        call(a, delete("/api/v1/tags/" + tag.get("id").asText())).andExpect(status().isNoContent());

        scan(users.c(), tag.get("code").asText(), "Sau khi xóa", null).andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("select count(*) from refound.tag_scans where tag_id = ?::uuid",
                Integer.class, tag.get("id").asText())).isZero();
    }

    @Test
    void deletingTagOrAccountRemovesChatImages() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        JsonNode tag = tree(create(a, "Ví da").andReturn().getResponse().getContentAsString());
        long scan = tree(scan(b, tag.get("code").asText(), "Mình nhặt được", null)
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString())
                .get("scanId").asLong();
        String ofA = image(a, scan);
        String ofB = image(b, scan);

        // B xóa tài khoản: lượt quét của B xóa theo, kéo theo cả ảnh A gửi trong cuộc chat đó
        assertThat(userRepository.deleteAccount(b.id(), "deleted:" + UUID.randomUUID(), "Người dùng đã xóa",
                Instant.now())).containsExactlyInAnyOrder(ofA, ofB);

        TestUser c = users.c(); // mỗi lần gọi users.c() là một người mới
        long scan2 = tree(scan(c, tag.get("code").asText(), "Của bạn à?", null)
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString())
                .get("scanId").asLong();
        String ofC = image(c, scan2);
        call(a, delete("/api/v1/tags/" + tag.get("id").asText())).andExpect(status().isNoContent());
        assertThat(storage.file(ofC)).isNull();
    }

    private String image(TestUser user, long scan) throws Exception {
        String url = tree(call(user, multipart("/api/v1/tags/scans/" + scan + "/messages/image")
                .file(new MockMultipartFile("image", "a.jpg", "image/jpeg",
                        new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF})))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString())
                .get("imageUrl").asText();
        String path = url.replace("https://storage.test/", "");
        assertThat(storage.file(path)).isNotNull();
        return path;
    }

    @Test
    void labelRulesAndLimit() throws Exception {
        TestUser a = users.a();
        create(a, "V").andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("label"));
        for (int i = 0; i < TagRules.MAX_TAGS; i++) {
            create(a, "Nhãn " + i).andExpect(status().isCreated());
        }
        create(a, "Nhãn thừa").andExpect(status().isConflict());
    }

    @Test
    void accountDeletionRemovesTagsAndScans() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String code = tree(create(a, "Tai nghe").andReturn().getResponse().getContentAsString()).get("code").asText();
        JsonNode other = tree(create(users.c(), "Sạc dự phòng").andReturn().getResponse().getContentAsString());
        scan(b, other.get("code").asText(), "B quét nhãn của C", null).andExpect(status().isCreated());

        userRepository.deleteAccount(a.id(), "deleted:" + UUID.randomUUID(), "Người dùng đã xóa", Instant.now());
        userRepository.deleteAccount(b.id(), "deleted:" + UUID.randomUUID(), "Người dùng đã xóa", Instant.now());

        assertThat(jdbc.queryForObject("select count(*) from refound.tags where code = ?", Integer.class, code))
                .isZero();
        assertThat(jdbc.queryForObject("select count(*) from refound.tag_scans where scanner_id = ?", Integer.class,
                b.id())).isZero();
    }

    private ResultActions create(TestUser user, String label) throws Exception {
        return call(user, post("/api/v1/tags").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("label", label))));
    }

    private ResultActions scan(TestUser user, String code, String message, Map<String, Object> location)
            throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("code", code, "message", message));
        body.put("location", location);
        return call(user, post("/api/v1/tags/scan").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(body)));
    }

    private ResultActions send(TestUser user, String chat, String body) throws Exception {
        return call(user, post(chat).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("body", body))));
    }

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }

    private JsonNode tree(String s) {
        try {
            return json.readTree(s);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
