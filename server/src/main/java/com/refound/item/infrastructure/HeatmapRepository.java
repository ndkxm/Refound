package com.refound.item.infrastructure;

import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Bản đồ nhiệt (FR-HEAT-01, 06 §6.2 P2): gom tin vào ô 100 m, chỉ trả ô có từ {@link #MIN_ITEMS} tin để không lộ
 * từng tin. Dùng {@code public_location} (tin nhặt đã làm tròn), tính cả tin đã đóng hay hết hạn vì đây là thống kê
 * nơi hay mất đồ; bỏ tin đã xóa và tin đang bị kiểm duyệt.
 */
@Repository
public class HeatmapRepository {

    public static final int MIN_ITEMS = 3;
    static final int CELL_M = 100;

    public record Cell(double lat, double lng, int count) {}

    private final JdbcTemplate jdbc;

    public HeatmapRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Ô lưới trong hệ mét EPSG:3857, trả về tâm ô (st_snaptogrid làm tròn về điểm lưới gần nhất nên điểm lưới chính
     * là tâm). shortcut: ở vĩ độ ~11° một ô 3857 rộng ~98 m thật, đủ cho thống kê; dùng ngoài vùng xích đạo thì đổi
     * sang hệ UTM của vùng đó.
     *
     * @param hour giờ trong ngày (0–23) theo giờ Việt Nam của {@code happened_at}; null là cả ngày
     */
    public List<Cell> cells(Integer hour) {
        return jdbc.query("""
                select st_y(c) as lat, st_x(c) as lng, n from (
                  select st_transform(cell, 4326) as c, n from (
                    select st_snaptogrid(st_transform(public_location::geometry, 3857), ?) as cell, count(*) as n
                    from refound.items
                    where deleted_at is null and status <> 'under_review'
                      and (?::int is null or extract(hour from happened_at at time zone 'Asia/Ho_Chi_Minh') = ?)
                    group by cell
                    having count(*) >= ?
                  ) g
                ) t
                order by n desc
                """, (rs, i) -> new Cell(rs.getDouble("lat"), rs.getDouble("lng"), rs.getInt("n")),
                CELL_M, hour, hour, MIN_ITEMS);
    }
}
