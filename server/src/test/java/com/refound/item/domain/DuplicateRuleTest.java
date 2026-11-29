package com.refound.item.domain;

import static org.assertj.core.api.Assertions.assertThat;

import com.refound.item.domain.DuplicateRule.Existing;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** FR-MATCH-04 (04 §4.5): cùng tác giả (lọc ở SQL), cùng loại, chưa đóng; ảnh gần giống, hoặc cùng danh mục, cách ≤ 200 m, lệch ≤ 48 giờ. */
class DuplicateRuleTest {

    static final Instant AT = Instant.parse("2026-11-29T03:00:00Z");
    static final UUID A = UUID.fromString("00000000-0000-0000-0000-00000000000a");
    static final UUID B = UUID.fromString("00000000-0000-0000-0000-00000000000b");
    static final List<Long> NO_IMAGE = List.of();
    static final long HASH = 0xFF00_0000_0000_0000L;

    static Existing old(UUID id, double distanceM, Duration gap, ItemStatus status) {
        return new Existing(id, ItemType.FOUND, "wallet", status, distanceM, AT.plus(gap), List.of());
    }

    static Existing old(double distanceM, Duration gap) {
        return old(A, distanceM, gap, ItemStatus.OPEN);
    }

    @Test
    void nearAndCloseInTimeIsDuplicate() {
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, NO_IMAGE, List.of(old(150, Duration.ofHours(-47)))))
                .contains(A);
    }

    /** Biên tính là trùng: đúng 200 m, đúng 48 giờ, cả trước lẫn sau. */
    @Test
    void boundariesAreInclusive() {
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, NO_IMAGE, List.of(old(200, Duration.ofHours(48))))).contains(A);
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, NO_IMAGE, List.of(old(200, Duration.ofHours(-48))))).contains(A);
    }

    @Test
    void tooFarOrTooLongApartIsNot() {
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, NO_IMAGE, List.of(old(201, Duration.ZERO)))).isEmpty();
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, NO_IMAGE, List.of(old(0, Duration.ofHours(49))))).isEmpty();
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, NO_IMAGE, List.of(old(0, Duration.ofHours(-49))))).isEmpty();
    }

    @Test
    void otherTypeOrCategoryIsNot() {
        assertThat(DuplicateRule.find(ItemType.LOST, "wallet", AT, NO_IMAGE, List.of(old(0, Duration.ZERO)))).isEmpty();
        assertThat(DuplicateRule.find(ItemType.FOUND, "phone", AT, NO_IMAGE, List.of(old(0, Duration.ZERO)))).isEmpty();
    }

    /** "Tin cũ chưa đóng": đang mở, đang xác minh chủ, đang kiểm duyệt vẫn tính; đã trả, đã đóng, hết hạn thì không. */
    @Test
    void onlyUnfinishedItemsCount() {
        for (ItemStatus s : List.of(ItemStatus.OPEN, ItemStatus.CLAIMED, ItemStatus.UNDER_REVIEW)) {
            assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, NO_IMAGE, List.of(old(A, 0, Duration.ZERO, s))))
                    .as(s.name()).contains(A);
        }
        for (ItemStatus s : List.of(ItemStatus.RETURNED, ItemStatus.CLOSED, ItemStatus.EXPIRED)) {
            assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, NO_IMAGE, List.of(old(A, 0, Duration.ZERO, s))))
                    .as(s.name()).isEmpty();
        }
    }

    @Test
    void severalMatchesReturnsNearest() {
        List<Existing> both = List.of(old(A, 120, Duration.ZERO, ItemStatus.OPEN), old(B, 30, Duration.ZERO, ItemStatus.OPEN));
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, NO_IMAGE, both)).contains(B);
    }

    /** Tin cũ khác danh mục, cách 5 km, lệch 30 ngày, chỉ giống ảnh. */
    static Existing withImage(long hash, ItemType type, ItemStatus status) {
        return new Existing(A, type, "other", status, 5000, AT.plus(Duration.ofDays(30)), List.of(-1L, hash)); // ảnh đầu khác hẳn: lệch 56 bit so với HASH
    }

    /** Biên ảnh: lệch đúng 10 bit (0x3FF) là trùng dù khác danh mục, chỗ, lúc; lệch 11 bit (0x7FF) thì không. */
    @Test
    void similarImageIsDuplicateRegardlessOfCategoryPlaceTime() {
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, List.of(HASH),
                List.of(withImage(HASH ^ 0x3FFL, ItemType.FOUND, ItemStatus.OPEN)))).contains(A);
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, List.of(HASH),
                List.of(withImage(HASH ^ 0x7FFL, ItemType.FOUND, ItemStatus.OPEN)))).isEmpty();
    }

    /** Ảnh giống vẫn phải cùng loại và tin cũ chưa đóng; tin mới không ảnh thì chỉ còn luật chỗ và lúc. */
    @Test
    void similarImageStillNeedsSameTypeAndUnfinished() {
        assertThat(DuplicateRule.find(ItemType.LOST, "wallet", AT, List.of(HASH),
                List.of(withImage(HASH, ItemType.FOUND, ItemStatus.OPEN)))).isEmpty();
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, List.of(HASH),
                List.of(withImage(HASH, ItemType.FOUND, ItemStatus.CLOSED)))).isEmpty();
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, NO_IMAGE,
                List.of(withImage(HASH, ItemType.FOUND, ItemStatus.OPEN)))).isEmpty();
    }
}
