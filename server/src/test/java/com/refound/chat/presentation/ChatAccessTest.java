package com.refound.chat.presentation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.support.IntegrationTest;
import com.refound.support.TestItems;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Test truy cập chéo X14, X15 (03 §3.4): A nhặt được, B là chủ, C người ngoài. */
@IntegrationTest
class ChatAccessTest {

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

    @Test
    void x14OutsiderAndAdminCannotReadOrSend() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String claim = claim(a, b);
        accept(a, claim);
        send(b, claim, "Hẹn ở cổng trường").andExpect(status().isCreated());

        for (TestUser outsider : new TestUser[] {users.c(), users.admin()}) {
            call(outsider, get("/api/v1/claims/" + claim + "/messages")).andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("NOT_FOUND"));
            send(outsider, claim, "Xen vào").andExpect(status().isNotFound());
            call(outsider, multipart("/api/v1/claims/" + claim + "/messages/image")
                    .file(new MockMultipartFile("image", "a.jpg", "image/jpeg",
                            new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF})))
                    .andExpect(status().isNotFound());
        }
        assertThat(messages(claim)).isEqualTo(1);
    }

    @Test
    void x15CannotSendBeforeAcceptOrAfterCompletion() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String claim = claim(a, b);

        send(b, claim, "Cho mình xin lại").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_STATE"));
        call(b, get("/api/v1/claims/" + claim + "/messages")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        accept(a, claim);
        call(a, post("/api/v1/claims/" + claim + "/manual-complete").contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Đã trả tận tay ở thư viện\"}")).andExpect(status().isOk());
        send(a, claim, "Cảm ơn").andExpect(status().isConflict());
        assertThat(messages(claim)).isZero();
    }

    // --- tiện ích ---

    private String claim(TestUser finder, TestUser owner) throws Exception {
        return json.readTree(call(owner, post("/api/v1/items/" + items.found(finder).insert() + "/claims")
                .contentType(MediaType.APPLICATION_JSON).content("{\"answer\":\"Thẻ xe\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asText();
    }

    private void accept(TestUser finder, String claim) throws Exception {
        call(finder, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isOk());
    }

    private ResultActions send(TestUser user, String claim, String body) throws Exception {
        return call(user, post("/api/v1/claims/" + claim + "/messages").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(java.util.Map.of("body", body))));
    }

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }

    private int messages(String claim) {
        return jdbc.queryForObject("select count(*) from refound.chat_messages where claim_id = ?::uuid",
                Integer.class, claim);
    }
}
