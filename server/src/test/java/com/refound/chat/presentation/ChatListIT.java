package com.refound.chat.presentation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.support.IntegrationTest;
import com.refound.support.TestItems;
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

/**
 * Tab Chat: {@code GET /chats} gộp chat của claim và của lượt quét nhãn. A nhặt được (và có nhãn), B là chủ (và là
 * người quét). Truy cập chéo X30 ở {@link ChatAccessTest}.
 */
@IntegrationTest
class ChatListIT {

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
    void listsBothKindsNewestFirst() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String claim = submittedClaim(a, b);
        accept(a, claim);
        send(b, claim, "Mai gặp");
        long scan = scan(a, b, "Ví đen", "Mình nhặt được ví");

        call(a, get("/api/v1/chats")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].kind").value("scan"))
                .andExpect(jsonPath("$[0].id").value(Long.toString(scan)))
                .andExpect(jsonPath("$[0].title").value("Ví đen"))
                .andExpect(jsonPath("$[0].lastType").value("text"))
                .andExpect(jsonPath("$[0].lastBody").value("Mình nhặt được ví"))
                .andExpect(jsonPath("$[0].lastMine").value(false))
                .andExpect(jsonPath("$[1].kind").value("claim"))
                .andExpect(jsonPath("$[1].id").value(claim))
                .andExpect(jsonPath("$[1].title").value(name(b)))
                .andExpect(jsonPath("$[1].lastBody").value("Mai gặp"));
        // cùng cuộc chat nhìn từ phía B
        call(b, get("/api/v1/chats")).andExpect(jsonPath("$[1].title").value(name(a)))
                .andExpect(jsonPath("$[1].lastMine").value(true));

        // tin vị trí mới đẩy chat của claim lên đầu
        call(a, post("/api/v1/claims/" + claim + "/messages").contentType(MediaType.APPLICATION_JSON)
                .content("{\"location\":{\"lat\":10.87,\"lng\":106.8}}")).andExpect(status().isCreated());
        call(a, get("/api/v1/chats")).andExpect(jsonPath("$[0].kind").value("claim"))
                .andExpect(jsonPath("$[0].lastType").value("location"))
                .andExpect(jsonPath("$[0].lastBody").doesNotExist());
    }

    @Test
    void scannerSeesNoLabelOrOwner() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        scan(a, b, "Balo xanh", "Mình gửi ở phòng bảo vệ");

        String scanner = body(call(b, get("/api/v1/chats")).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").doesNotExist()));
        assertThat(scanner).doesNotContain("Balo xanh").doesNotContain(a.id().toString()).doesNotContain(name(a));
        assertThat(body(call(a, get("/api/v1/chats")))).contains("Balo xanh")
                .doesNotContain(b.id().toString()).doesNotContain(name(b));
    }

    @Test
    void onlyRealChats() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String cancelled = submittedClaim(a, b);
        for (TestUser u : new TestUser[] {a, b}) {
            call(u, get("/api/v1/chats")).andExpect(jsonPath("$.length()").value(0));
        }

        accept(a, cancelled);
        for (TestUser u : new TestUser[] {a, b}) {
            call(u, get("/api/v1/chats")).andExpect(jsonPath("$.length()").value(1))
                    .andExpect(jsonPath("$[0].lastType").doesNotExist())
                    .andExpect(jsonPath("$[0].lastAt").isString());
        }

        call(b, post("/api/v1/claims/" + cancelled + "/cancel").contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Mình tìm thấy ở nhà rồi\"}")).andExpect(status().isOk());
        call(a, get("/api/v1/chats")).andExpect(jsonPath("$.length()").value(0));

        String done = submittedClaim(a, b);
        accept(a, done);
        send(b, done, "Cảm ơn bạn");
        call(a, post("/api/v1/claims/" + done + "/manual-complete").contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Đã trả tận tay ở thư viện\"}")).andExpect(status().isOk());
        call(b, get("/api/v1/chats")).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(done));
    }

    @Test
    void openingClearsUnreadAndNextMessageNotifiesAgain() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        String claim = submittedClaim(a, b);
        accept(a, claim);

        send(b, claim, "Chào bạn");
        call(a, get("/api/v1/chats")).andExpect(jsonPath("$[0].unread").value(true));
        call(b, get("/api/v1/chats")).andExpect(jsonPath("$[0].unread").value(false));
        assertThat(notifications(a, "chat_message")).isEqualTo(1);

        call(a, post("/api/v1/chats/claim/" + claim + "/read")).andExpect(status().isNoContent());
        call(a, get("/api/v1/chats")).andExpect(jsonPath("$[0].unread").value(false));

        send(b, claim, "Bạn rảnh không");
        call(a, get("/api/v1/chats")).andExpect(jsonPath("$[0].unread").value(true));
        assertThat(notifications(a, "chat_message")).isEqualTo(2);

        long scan = scan(a, b, "Ví đen", "Mình nhặt được ví");
        call(a, post("/api/v1/tags/scans/" + scan + "/messages").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("body", "Cảm ơn bạn")))).andExpect(status().isCreated());
        call(b, get("/api/v1/chats")).andExpect(jsonPath("$[0].unread").value(true));
        call(b, post("/api/v1/chats/scan/" + scan + "/read")).andExpect(status().isNoContent());
        call(b, get("/api/v1/chats")).andExpect(jsonPath("$[0].unread").value(false));

        call(a, post("/api/v1/chats/khac/1/read")).andExpect(status().isNotFound());
    }

    // --- tiện ích ---

    private String submittedClaim(TestUser finder, TestUser owner) throws Exception {
        return tree(call(owner, post("/api/v1/items/" + items.found(finder).insert() + "/claims")
                .contentType(MediaType.APPLICATION_JSON).content("{\"answer\":\"Thẻ xe\"}"))
                .andExpect(status().isCreated())).get("id").asText();
    }

    private void accept(TestUser finder, String claim) throws Exception {
        call(finder, post("/api/v1/claims/" + claim + "/accept")).andExpect(status().isOk());
    }

    private void send(TestUser user, String claim, String body) throws Exception {
        call(user, post("/api/v1/claims/" + claim + "/messages").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("body", body)))).andExpect(status().isCreated());
    }

    private long scan(TestUser owner, TestUser scanner, String label, String message) throws Exception {
        String code = tree(call(owner, post("/api/v1/tags").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("label", label)))).andExpect(status().isCreated()))
                .get("code").asText();
        return tree(call(scanner, post("/api/v1/tags/scan").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("code", code, "message", message))))
                .andExpect(status().isCreated())).get("scanId").asLong();
    }

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }

    private JsonNode tree(ResultActions res) throws Exception {
        return json.readTree(body(res));
    }

    private static String body(ResultActions res) throws Exception {
        return res.andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
    }

    private String name(TestUser user) {
        return jdbc.queryForObject("select display_name from refound.users where id = ?", String.class, user.id());
    }

    private int notifications(TestUser user, String type) {
        return jdbc.queryForObject("select count(*) from refound.notifications where user_id = ? and type = ?",
                Integer.class, user.id(), type);
    }
}
