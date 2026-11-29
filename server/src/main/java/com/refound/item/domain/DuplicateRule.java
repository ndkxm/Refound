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
 * cùng một người đăng hai lần. Tin cũ cùng loại, chưa đóng bị nghi trùng khi <b>một trong hai</b>:
 * <ul>
 *   <li>có ảnh gần giống (dHash lệch ≤ {@link ImageHash#MAX_DISTANCE} bit), bất kể danh mục, chỗ, lúc;</li>
 *   <li>cùng danh mục, cách ≤ 200 m, lệch ≤ 48 giờ (cho tin không có ảnh).</li>
 * </ul>
 * Tin cũ đã lọc sẵn theo tác giả và chưa xóa ở SQL.
 */
public final class DuplicateRule {

    static final double MAX_DISTANCE_M = 200;
    static final Duration MAX_GAP = Duration.ofHours(48);
    private static final Set<ItemStatus> UNFINISHED = Set.of(ItemStatus.OPEN, ItemStatus.CLAIMED, ItemStatus.UNDER_REVIEW);

    private DuplicateRule() {}

    /**
     * Một tin cũ của cùng tác giả, {@code distanceM} là khoảng cách giữa hai vị trí chính xác, {@code hashes} là dHash
     * các ảnh giải mã được.
     */
    public record Existing(UUID id, ItemType type, String category, ItemStatus status, double distanceM,
            Instant happenedAt, List<Long> hashes) {}

    /** Tin cũ gần nhất bị nghi trùng với tin sắp đăng (có ảnh {@code hashes}), rỗng nếu không có. */
    public static Optional<UUID> find(ItemType type, String category, Instant happenedAt, List<Long> hashes,
            List<Existing> existing) {
        return existing.stream()
                .filter(e -> e.type() == type && UNFINISHED.contains(e.status()))
                .filter(e -> similarImage(hashes, e.hashes()) || nearInPlaceAndTime(category, happenedAt, e))
                .min(Comparator.comparingDouble(Existing::distanceM))
                .map(Existing::id);
    }

    private static boolean similarImage(List<Long> a, List<Long> b) {
        return a.stream().anyMatch(x -> b.stream().anyMatch(y -> ImageHash.distance(x, y) <= ImageHash.MAX_DISTANCE));
    }

    private static boolean nearInPlaceAndTime(String category, Instant happenedAt, Existing e) {
        return e.category().equals(category)
                && e.distanceM() <= MAX_DISTANCE_M
                && Duration.between(happenedAt, e.happenedAt()).abs().compareTo(MAX_GAP) <= 0;
    }
}
