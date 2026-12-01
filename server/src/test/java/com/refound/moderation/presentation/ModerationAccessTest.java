package com.refound.moderation.presentation;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.refound.support.IntegrationTest;
import com.refound.support.TestItems;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Test truy cập chéo X18 (người thường gọi {@code /admin/**}) và X22 (xem lịch sử uy tín của người khác), 03 §3.4. */
@IntegrationTest
class ModerationAccessTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TestUsers users;

    @Autowired
    TestItems items;

    @Test
    void x18RegularUserGets403OnEveryAdminEndpoint() throws Exception {
        TestUser b = users.b();
        UUID item = items.found(users.a()).insert();
        UUID someone = users.c().id();
        forbidden(call(b, get("/api/v1/admin/reports")));
        forbidden(call(b, post("/api/v1/admin/items/" + item + "/restore")));
        forbidden(call(b, post("/api/v1/admin/items/" + item + "/remove")));
        forbidden(call(b, post("/api/v1/admin/claims/" + UUID.randomUUID() + "/resolve")
                .contentType(MediaType.APPLICATION_JSON).content("{}")));
        forbidden(call(b, post("/api/v1/admin/users/" + someone + "/lock")));
        forbidden(call(b, post("/api/v1/admin/users/" + someone + "/unlock")));
    }

    @Test
    void x22CannotReadSomeoneElsesReputationHistory() throws Exception {
        TestUser a = users.a();
        TestUser b = users.b();
        forbidden(call(b, get("/api/v1/reputation-events?userId=" + a.id())));
        call(b, get("/api/v1/reputation-events?userId=" + b.id())).andExpect(status().isOk());
        call(users.admin(), get("/api/v1/reputation-events?userId=" + a.id())).andExpect(status().isOk());
    }

    private ResultActions call(TestUser user, MockHttpServletRequestBuilder req) throws Exception {
        return mvc.perform(req.header("Authorization", user.bearer()));
    }

    private static void forbidden(ResultActions r) throws Exception {
        r.andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }
}
