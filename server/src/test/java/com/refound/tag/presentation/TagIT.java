package com.refound.tag.presentation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.auth.infrastructure.UserRepository;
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

    @Test
    void scanNotifiesOwnerWithMessageAndLocation() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        JsonNode tag = create(a, "Ví đen").andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").isString()).andExpect(jsonPath("$.scanCount").value(0))
                .andReturn().getResponse().getContentAsString().transform(this::tree);
        String id = tag.get("id").asText();
        assertThat(tag.get("code").asText()).hasSize(16);

        scan(b, tag.get("code").asText(), "Ở thư viện tầng 2", Map.of("lat", 10.8703, "lng", 106.8031))
                .andExpect(status().isNoContent());

        call(a, get("/api/v1/tags/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.scans.length()").value(1))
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
    void locationIsOptional() throws Exception {
        TestUser a = users.a();
        JsonNode tag = tree(create(a, "Chìa khóa").andReturn().getResponse().getContentAsString());
        scan(users.b(), tag.get("code").asText(), "Để ở căn tin", null).andExpect(status().isNoContent());
        call(a, get("/api/v1/tags/" + tag.get("id").asText()))
                .andExpect(jsonPath("$.scans[0].location").doesNotExist());
    }

    @Test
    void rescanSameTagIsRateLimitedPerScanner() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String code = tree(create(a, "Áo khoác").andReturn().getResponse().getContentAsString()).get("code").asText();

        scan(b, code, "Lần 1", null).andExpect(status().isNoContent());
        scan(b, code, "Lần 2", null).andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"))
                .andExpect(jsonPath("$.retryAfterSeconds").isNumber());
        scan(users.c(), code, "Người khác thì được", null).andExpect(status().isNoContent());

        // Lần quét đầu của B lùi về quá 10 phút: B quét lại được.
        jdbc.update("update refound.tag_scans set created_at = ? where scanner_id = ?",
                java.sql.Timestamp.from(Instant.now().minus(TagRules.RESCAN_WINDOW).minusSeconds(5)), b.id());
        scan(b, code, "Lần 3", null).andExpect(status().isNoContent());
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
        scan(users.b(), tag.get("code").asText(), "Trước khi xóa", null).andExpect(status().isNoContent());

        call(a, delete("/api/v1/tags/" + tag.get("id").asText())).andExpect(status().isNoContent());

        scan(users.c(), tag.get("code").asText(), "Sau khi xóa", null).andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("select count(*) from refound.tag_scans where tag_id = ?::uuid",
                Integer.class, tag.get("id").asText())).isZero();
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
        scan(b, other.get("code").asText(), "B quét nhãn của C", null).andExpect(status().isNoContent());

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
