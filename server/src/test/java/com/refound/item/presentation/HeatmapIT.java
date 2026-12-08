package com.refound.item.presentation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.support.IntegrationTest;
import com.refound.support.TestItems;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

/**
 * FR-HEAT-01: ô ≥ 3 tin, bỏ tin xóa và tin đang kiểm duyệt, lọc theo giờ Việt Nam. DB dùng chung cho cả lượt test
 * nên mỗi test đặt tin ở một điểm ngẫu nhiên riêng và chỉ xét ô quanh điểm đó.
 */
@IntegrationTest
class HeatmapIT {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    @Autowired
    TestUsers users;

    @Autowired
    TestItems items;

    @Test
    void onlyCellsWithAtLeastThreeItems() throws Exception {
        TestUser a = users.a();
        double[] busy = TestItems.randomSpot();
        double[] quiet = TestItems.randomSpot();
        for (int i = 0; i < 3; i++) {
            items.lost(a).at(busy[0], busy[1]).insert();
        }
        items.found(a).at(quiet[0], quiet[1]).insert();
        items.lost(a).at(quiet[0], quiet[1]).insert();

        assertThat(countNear(heatmap(a, ""), busy)).isEqualTo(List.of(3));
        assertThat(countNear(heatmap(a, ""), quiet)).isEmpty();
    }

    @Test
    void skipsDeletedAndUnderReview() throws Exception {
        TestUser a = users.a();
        double[] spot = TestItems.randomSpot();
        items.lost(a).at(spot[0], spot[1]).insert();
        items.lost(a).at(spot[0], spot[1]).status("closed").insert(); // tin đã đóng vẫn tính
        items.lost(a).at(spot[0], spot[1]).deleted().insert();
        items.lost(a).at(spot[0], spot[1]).status("under_review").insert();

        assertThat(countNear(heatmap(a, ""), spot)).isEmpty();
    }

    @Test
    void filtersByVietnamHour() throws Exception {
        TestUser a = users.a();
        double[] spot = TestItems.randomSpot();
        Instant tenAmVn = Instant.parse("2026-12-01T03:15:00Z"); // 10:15 giờ Việt Nam
        for (int i = 0; i < 3; i++) {
            items.lost(a).at(spot[0], spot[1]).happenedAt(tenAmVn).insert();
        }

        assertThat(countNear(heatmap(a, "?hour=10"), spot)).isEqualTo(List.of(3));
        assertThat(countNear(heatmap(a, "?hour=3"), spot)).isEmpty();
    }

    @Test
    void rejectsBadHourAndAnonymous() throws Exception {
        TestUser a = users.a();
        mvc.perform(get("/api/v1/stats/heatmap?hour=24").header("Authorization", a.bearer()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        mvc.perform(get("/api/v1/stats/heatmap")).andExpect(status().isUnauthorized());
    }

    private JsonNode heatmap(TestUser user, String query) throws Exception {
        return json.readTree(mvc.perform(get("/api/v1/stats/heatmap" + query).header("Authorization", user.bearer()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    /** Số tin của các ô có tâm cách {@code spot} dưới 100 m. */
    private static List<Integer> countNear(JsonNode cells, double[] spot) {
        List<Integer> counts = new ArrayList<>();
        for (JsonNode c : cells) {
            if (meters(c.get("lat").asDouble(), c.get("lng").asDouble(), spot[0], spot[1]) < 100) {
                counts.add(c.get("count").asInt());
            }
        }
        return counts;
    }

    private static double meters(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double h = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
    }
}
