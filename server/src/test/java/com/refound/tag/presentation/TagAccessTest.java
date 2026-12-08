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

        // Người quét không nhận lại gì: không tên nhãn, không chủ.
        String scanBody = scan(b, tag.get("code").asText(), "Mình gửi ở phòng bảo vệ khu A")
                .andExpect(status().isNoContent()).andReturn().getResponse().getContentAsString();
        assertThat(scanBody).isEmpty();

        // Chủ đọc được lời nhắn nhưng không có id hay tên người quét.
        String detail = call(a, get("/api/v1/tags/" + tag.get("id").asText())).andExpect(status().isOk())
                .andExpect(jsonPath("$.scans[0].message").value("Mình gửi ở phòng bảo vệ khu A"))
                .andReturn().getResponse().getContentAsString();
        assertThat(detail).doesNotContain(b.id().toString()).doesNotContain("Người B").doesNotContain("scanner");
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

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }
}
