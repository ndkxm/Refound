package com.refound.item.domain;

import static org.assertj.core.api.Assertions.assertThat;

import com.refound.item.domain.DuplicateRule.Existing;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** FR-MATCH-04 (04 §4.5): cùng tác giả (lọc ở SQL), cùng loại, cùng danh mục, cách ≤ 200 m, lệch ≤ 48 giờ, chưa đóng. */
class DuplicateRuleTest {

    static final Instant AT = Instant.parse("2026-11-29T03:00:00Z");
    static final UUID A = UUID.fromString("00000000-0000-0000-0000-00000000000a");
    static final UUID B = UUID.fromString("00000000-0000-0000-0000-00000000000b");

    static Existing old(UUID id, double distanceM, Duration gap, ItemStatus status) {
        return new Existing(id, ItemType.FOUND, "wallet", status, distanceM, AT.plus(gap));
    }

    static Existing old(double distanceM, Duration gap) {
        return old(A, distanceM, gap, ItemStatus.OPEN);
    }

    @Test
    void nearAndCloseInTimeIsDuplicate() {
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, List.of(old(150, Duration.ofHours(-47)))))
                .contains(A);
    }

    /** Biên tính là trùng: đúng 200 m, đúng 48 giờ, cả trước lẫn sau. */
    @Test
    void boundariesAreInclusive() {
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, List.of(old(200, Duration.ofHours(48))))).contains(A);
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, List.of(old(200, Duration.ofHours(-48))))).contains(A);
    }

    @Test
    void tooFarOrTooLongApartIsNot() {
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, List.of(old(201, Duration.ZERO)))).isEmpty();
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, List.of(old(0, Duration.ofHours(49))))).isEmpty();
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, List.of(old(0, Duration.ofHours(-49))))).isEmpty();
    }

    @Test
    void otherTypeOrCategoryIsNot() {
        assertThat(DuplicateRule.find(ItemType.LOST, "wallet", AT, List.of(old(0, Duration.ZERO)))).isEmpty();
        assertThat(DuplicateRule.find(ItemType.FOUND, "phone", AT, List.of(old(0, Duration.ZERO)))).isEmpty();
    }

    /** "Tin cũ chưa đóng": đang mở, đang xác minh chủ, đang kiểm duyệt vẫn tính; đã trả, đã đóng, hết hạn thì không. */
    @Test
    void onlyUnfinishedItemsCount() {
        for (ItemStatus s : List.of(ItemStatus.OPEN, ItemStatus.CLAIMED, ItemStatus.UNDER_REVIEW)) {
            assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, List.of(old(A, 0, Duration.ZERO, s))))
                    .as(s.name()).contains(A);
        }
        for (ItemStatus s : List.of(ItemStatus.RETURNED, ItemStatus.CLOSED, ItemStatus.EXPIRED)) {
            assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, List.of(old(A, 0, Duration.ZERO, s))))
                    .as(s.name()).isEmpty();
        }
    }

    @Test
    void severalMatchesReturnsNearest() {
        List<Existing> both = List.of(old(A, 120, Duration.ZERO, ItemStatus.OPEN), old(B, 30, Duration.ZERO, ItemStatus.OPEN));
        assertThat(DuplicateRule.find(ItemType.FOUND, "wallet", AT, both)).contains(B);
    }
}
