package com.refound.chat.presentation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

    @Test
    void bodyMustBe1To1000Characters() throws Exception {
        TestUser a = users.a();
        String claim = acceptedClaim(a, users.b());
        send(a, claim, "   ").andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("body"));
        send(a, claim, "x".repeat(1001)).andExpect(status().isBadRequest());
        send(a, claim, "x".repeat(1000)).andExpect(status().isCreated());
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

    private int chatNotifications(TestUser user) {
        return jdbc.queryForObject(
                "select count(*) from refound.notifications where user_id = ? and type = 'chat_message'",
                Integer.class, user.id());
    }
}
