package com.refound.item.domain;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Nghi đăng trùng (FR-MATCH-04, 04 §4.5), hàm thuần. Một món đồ thật chỉ có một người giữ, nên trùng thực tế là
 * cùng một người đăng hai lần: cùng loại, cùng danh mục, cách ≤ 200 m, lệch ≤ 48 giờ, tin cũ chưa đóng.
 * Tin cũ đã lọc sẵn theo tác giả và chưa xóa ở SQL.
 */
public final class DuplicateRule {

    static final double MAX_DISTANCE_M = 200;
    public static final Duration MAX_GAP = Duration.ofHours(48);
    private static final Set<ItemStatus> UNFINISHED = Set.of(ItemStatus.OPEN, ItemStatus.CLAIMED, ItemStatus.UNDER_REVIEW);

    private DuplicateRule() {}

    /** Một tin cũ của cùng tác giả, {@code distanceM} là khoảng cách giữa hai vị trí chính xác. */
    public record Existing(UUID id, ItemType type, String category, ItemStatus status, double distanceM, Instant happenedAt) {}

    /** Tin cũ gần nhất bị nghi trùng với tin sắp đăng, rỗng nếu không có. */
    public static Optional<UUID> find(ItemType type, String category, Instant happenedAt, List<Existing> existing) {
        return existing.stream()
                .filter(e -> e.type() == type && e.category().equals(category) && UNFINISHED.contains(e.status()))
                .filter(e -> e.distanceM() <= MAX_DISTANCE_M)
                .filter(e -> Duration.between(happenedAt, e.happenedAt()).abs().compareTo(MAX_GAP) <= 0)
                .min(Comparator.comparingDouble(Existing::distanceM))
                .map(Existing::id);
    }
}
