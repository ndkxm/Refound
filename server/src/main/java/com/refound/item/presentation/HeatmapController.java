package com.refound.item.presentation;

import com.refound.common.ApiException;
import com.refound.common.ApiException.FieldError;
import com.refound.item.infrastructure.HeatmapRepository;
import com.refound.item.infrastructure.HeatmapRepository.Cell;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Bản đồ nhiệt nơi hay mất đồ (FR-HEAT-01). Chỉ có số đếm theo ô, ai đăng nhập cũng xem được. */
@RestController
public class HeatmapController {

    private final HeatmapRepository heatmap;

    public HeatmapController(HeatmapRepository heatmap) {
        this.heatmap = heatmap;
    }

    @GetMapping("/api/v1/stats/heatmap")
    public List<Cell> heatmap(@RequestParam(required = false) Integer hour) {
        if (hour != null && (hour < 0 || hour > 23)) {
            throw ApiException.validation(List.of(new FieldError("hour", "hour từ 0 đến 23")));
        }
        return heatmap.cells(hour);
    }
}
