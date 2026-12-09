package com.refound.matching.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.support.IntegrationTest;
import com.refound.support.TestItems;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Random;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

/**
 * 13.4, FR-MATCH-07: đối chiếu theo nhận diện kín chạy ngay sau khi đăng hoặc sửa tin giấy tờ, qua API thật. Hai tin
 * cách nhau khoảng 5 km và 10 ngày, ngoài lọc cứng của đối chiếu nền (3 km). DB dùng chung giữa các test nên mỗi ca
 * dùng họ tên, số ngẫu nhiên để không khớp nhầm tin giấy tờ của test khác.
 */
@IntegrationTest
class IdentityMatchIT {

    private static final Random RANDOM = new Random();

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    @Autowired
    TestUsers users;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void sameNameAndSuffixFarApartNotifiesBothOnce() throws Exception {
        TestUser loser = users.a();
        TestUser finder = users.b();
        String name = name();
        String no = suffix();
        UUID lost = post(loser, lost(name.toLowerCase(), "b21dccn" + no.toLowerCase()));
        UUID found = post(finder, found(name, "B21-DCCN-" + no));

        assertThat(candidate(lost, found)).isEqualTo(Map.of("source", "identity", "score", 1.0f));
        assertThat(notifications(loser, "match_found")).isEqualTo(1);
        assertThat(notifications(finder, "match_found_finder")).isEqualTo(1);

        mvc.perform(get("/api/v1/items/" + lost + "/matches").header("Authorization", loser.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].source").value("identity"))
                .andExpect(jsonPath("$[0].reasons[0]").value("Trùng họ tên và 4 số cuối trên thẻ"));

        // sửa tin mà vẫn trùng: chạy lại không báo lần hai
        edit(finder, found, identity(name, no));
        assertThat(notifications(loser, "match_found")).isEqualTo(1);
    }

    @Test
    void suffixOnlyIsStoredWithoutPushAndNameOnlyIsIgnored() throws Exception {
        TestUser loser = users.a();
        String name = name();
        String no = suffix();
        UUID lost = post(loser, lost(name, no));
        UUID sameSuffix = post(users.b(), found(name(), "0790 1234 " + no));
        UUID sameName = post(users.c(), found(name, suffix()));

        Map<String, Object> c = candidate(lost, sameSuffix);
        assertThat(c.get("source")).isEqualTo("identity");
        assertThat((Float) c.get("score")).isLessThan(1f);
        assertThat(candidate(lost, sameName)).isNull();
        assertThat(notifications(loser, "match_found")).isZero();
    }

    @Test
    void blockedUsersGetNoCandidate() throws Exception {
        TestUser loser = users.a();
        TestUser finder = users.b();
        jdbc.update("insert into refound.user_blocks (blocker_id, blocked_id) values (?, ?)", finder.id(), loser.id());
        String name = name();
        String no = suffix();
        UUID lost = post(loser, lost(name, no));
        UUID found = post(finder, found(name, no));

        assertThat(candidate(lost, found)).isNull();
        assertThat(notifications(loser, "match_found")).isZero();
    }

    @Test
    void editingIdentityOrCategoryAwayRemovesCandidate() throws Exception {
        TestUser loser = users.a();
        TestUser finder = users.b();
        String name = name();
        String no = suffix();
        UUID lost = post(loser, lost(name, no));
        UUID found = post(finder, found(name, no));
        assertThat(candidate(lost, found)).isNotNull();

        edit(loser, lost, identity(name, suffix()));
        assertThat(candidate(lost, found)).isNull();

        edit(loser, lost, identity(name, no));
        assertThat(candidate(lost, found)).isNotNull();

        edit(finder, found, "{\"category\": \"wallet\"}"); // ví không nhạy cảm: nhận diện bị bỏ
        assertThat(candidate(lost, found)).isNull();
    }

    /** Họ tên có tên riêng ngẫu nhiên (chỉ chữ cái) để không trùng tin của test khác. */
    private static String name() {
        StringBuilder given = new StringBuilder("Nguyễn Văn ");
        for (int i = 0; i < 8; i++) {
            given.append((char) ('A' + RANDOM.nextInt(26)));
        }
        return given.toString();
    }

    /** 4 ký tự cuối ngẫu nhiên (chữ hoa, số). */
    private static String suffix() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 4).toUpperCase();
    }

    private String identity(String fullName, String suffix) throws Exception {
        return json.writeValueAsString(Map.of("identity", Map.of("fullName", fullName, "suffix", suffix)));
    }

    private Map<String, Object> lost(String fullName, String suffix) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("type", "lost");
        m.put("category", "student_card");
        m.put("description", "Thẻ sinh viên bị mất");
        m.put("happenedAt", "2026-11-20T09:00:00+07:00");
        m.put("location", Map.of("lat", 10.8705, "lng", 106.8035));
        m.put("radiusM", 200);
        m.put("identity", Map.of("fullName", fullName, "suffix", suffix));
        return m;
    }

    private Map<String, Object> found(String fullName, String suffix) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("type", "found");
        m.put("category", "student_card");
        m.put("description", "Nhặt được thẻ sinh viên");
        m.put("happenedAt", "2026-11-30T09:00:00+07:00"); // 10 ngày sau
        m.put("location", Map.of("lat", 10.9155, "lng", 106.8035)); // khoảng 5 km về phía bắc
        m.put("question", "Họ tên đầy đủ và 4 số cuối trên thẻ là gì?");
        m.put("answer", "Đối chiếu với thẻ tôi đang giữ");
        m.put("identity", Map.of("fullName", fullName, "suffix", suffix));
        return m;
    }

    private UUID post(TestUser user, Map<String, Object> data) throws Exception {
        MockMultipartHttpServletRequestBuilder req = multipart("/api/v1/items");
        req.file(new MockMultipartFile("data", "", MediaType.APPLICATION_JSON_VALUE, json.writeValueAsBytes(data)));
        if ("found".equals(data.get("type"))) {
            req.file(new MockMultipartFile("full", "f.jpg", "image/jpeg", TestItems.JPEG));
            req.file(new MockMultipartFile("thumb", "t.jpg", "image/jpeg", TestItems.JPEG));
        }
        String body = mvc.perform(req.header("Authorization", user.bearer()))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return UUID.fromString(json.readTree(body).get("id").asText());
    }

    private void edit(TestUser user, UUID item, String body) throws Exception {
        mvc.perform(patch("/api/v1/items/" + item).header("Authorization", user.bearer())
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isOk());
    }

    private Map<String, Object> candidate(UUID lost, UUID found) {
        return jdbc.queryForList("""
                select source, score from refound.match_candidates where lost_item_id = ? and found_item_id = ?
                """, lost, found).stream().findFirst().orElse(null);
    }

    private int notifications(TestUser user, String type) {
        return jdbc.queryForObject("select count(*) from refound.notifications where user_id = ? and type = ?",
                Integer.class, user.id(), type);
    }
}
