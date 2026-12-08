package com.refound.tag.presentation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.support.IntegrationTest;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Truy cập chéo nhãn QR (FR-TAG-01): A chủ nhãn, B người quét, C người ngoài, admin. */
@IntegrationTest
class TagAccessTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    @Autowired
    TestUsers users;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void othersCannotReadListOrDeleteTag() throws Exception {
        TestUser a = users.a();
        JsonNode tag = create(a, "Ví đen");
        String id = tag.get("id").asText();

        for (TestUser other : new TestUser[] {users.c(), users.admin()}) {
            call(other, get("/api/v1/tags/" + id)).andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("NOT_FOUND"));
            call(other, delete("/api/v1/tags/" + id)).andExpect(status().isNotFound());
            call(other, get("/api/v1/tags")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        }
        assertThat(jdbc.queryForObject("select count(*) from refound.tags where id = ?::uuid", Integer.class, id))
                .isEqualTo(1);
    }

    @Test
    void scannerAndOwnerStayAnonymous() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        JsonNode tag = create(a, "Balo xanh của Kiên");

        // Người quét chỉ nhận id cuộc trò chuyện: không tên nhãn, không chủ.
        String scanBody = scan(b, tag.get("code").asText(), "Mình gửi ở phòng bảo vệ khu A")
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        JsonNode scanned = json.readTree(scanBody);
        assertThat(scanned.size()).isEqualTo(1);
        assertThat(scanned.get("scanId").isNumber()).isTrue();
        String chat = "/api/v1/tags/scans/" + scanned.get("scanId").asLong() + "/messages";
        send(a, chat, "Cảm ơn bạn").andExpect(status().isCreated());

        // Tin nhắn hai chiều không lộ id hay tên của ai.
        for (TestUser party : new TestUser[] {a, b}) {
            assertThat(call(party, get(chat)).andExpect(status().isOk()).andReturn().getResponse()
                    .getContentAsString()).doesNotContain(a.id().toString()).doesNotContain(b.id().toString())
                    .doesNotContain("Balo xanh");
        }

        // Chủ đọc được lời nhắn nhưng không có id hay tên người quét.
        String detail = call(a, get("/api/v1/tags/" + tag.get("id").asText())).andExpect(status().isOk())
                .andExpect(jsonPath("$.scans[0].message").value("Mình gửi ở phòng bảo vệ khu A"))
                .andReturn().getResponse().getContentAsString();
        assertThat(detail).doesNotContain(b.id().toString()).doesNotContain("Người B").doesNotContain("scanner");
    }

    @Test
    void outsidersCannotReadOrSendInScanChat() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        JsonNode tag = create(a, "Ví đen");
        long scanId = json.readTree(scan(b, tag.get("code").asText(), "Mình nhặt được ví").andExpect(status()
                .isCreated()).andReturn().getResponse().getContentAsString()).get("scanId").asLong();
        String chat = "/api/v1/tags/scans/" + scanId + "/messages";

        for (TestUser outsider : new TestUser[] {users.c(), users.admin()}) {
            call(outsider, get(chat)).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
            send(outsider, chat, "Xen vào").andExpect(status().isNotFound());
        }
        assertThat(jdbc.queryForObject("select count(*) from refound.chat_messages where scan_id = ?", Integer.class,
                scanId)).isEqualTo(1);
    }

    private JsonNode create(TestUser user, String label) throws Exception {
        return json.readTree(call(user, post("/api/v1/tags").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("label", label)))).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
    }

    private ResultActions scan(TestUser user, String code, String message) throws Exception {
        return call(user, post("/api/v1/tags/scan").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("code", code, "message", message))));
    }

    private ResultActions send(TestUser user, String chat, String body) throws Exception {
        return call(user, post(chat).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("body", body))));
    }

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }
}
