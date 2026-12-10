package com.refound.notification.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.refound.auth.domain.NotificationPrefs;
import java.util.Arrays;
import org.junit.jupiter.api.Test;

class NotificationTypeTest {

    @Test
    void claimTypesFollowClaimSwitchOnly() {
        NotificationPrefs claimOff = new NotificationPrefs(true, false, true, true);
        NotificationPrefs onlyClaim = new NotificationPrefs(false, true, false, false);
        for (NotificationType t : NotificationType.values()) {
            if (t.name().startsWith("CLAIM_")) {
                assertThat(t.pushEnabled(claimOff)).as(t.name()).isFalse();
                assertThat(t.pushEnabled(onlyClaim)).as(t.name()).isTrue();
                assertThat(t.screen()).isEqualTo("claim");
            }
        }
    }

    @Test
    void chatMessageFollowsChatSwitchAndOpensClaim() {
        NotificationType t = NotificationType.CHAT_MESSAGE;
        assertThat(t.pushEnabled(new NotificationPrefs(true, true, false, true))).isFalse();
        assertThat(t.pushEnabled(new NotificationPrefs(false, false, true, false))).isTrue();
        assertThat(t.screen()).isEqualTo("claim");
    }

    @Test
    void matchFoundFollowsMatchSwitchAndOpensItem() {
        NotificationType t = NotificationType.MATCH_FOUND;
        assertThat(t.pushEnabled(new NotificationPrefs(false, true, true, true))).isFalse();
        assertThat(t.pushEnabled(new NotificationPrefs(true, false, false, false))).isTrue();
        assertThat(t.screen()).isEqualTo("item");
    }

    @Test
    void tagScannedFollowsMatchSwitchAndOpensTag() {
        NotificationType t = NotificationType.TAG_SCANNED;
        assertThat(t.pushEnabled(new NotificationPrefs(false, true, true, true))).isFalse();
        assertThat(t.pushEnabled(new NotificationPrefs(true, false, false, false))).isTrue();
        assertThat(t.screen()).isEqualTo("tag");
    }

    @Test
    void tagMessageFollowsChatSwitchAndOpensTagChat() {
        NotificationType t = NotificationType.TAG_MESSAGE;
        assertThat(t.pushEnabled(new NotificationPrefs(true, true, false, true))).isFalse();
        assertThat(t.pushEnabled(new NotificationPrefs(false, false, true, false))).isTrue();
        assertThat(t.screen()).isEqualTo("tag-chat");
    }

    /** Quyết định kiểm duyệt về tin của mình luôn được push, kể cả khi tắt hết. */
    @Test
    void moderationTypesAlwaysPushAndOpenItem() {
        NotificationPrefs allOff = new NotificationPrefs(false, false, false, false);
        for (NotificationType t : new NotificationType[] {
                NotificationType.ITEM_UNDER_REVIEW, NotificationType.ITEM_RESTORED, NotificationType.ITEM_REMOVED}) {
            assertThat(t.pushEnabled(allOff)).as(t.name()).isTrue();
            assertThat(t.screen()).isEqualTo("item");
        }
    }

    @Test
    void dbCodesRoundTripAndAreUnique() {
        for (NotificationType t : NotificationType.values()) {
            assertThat(NotificationType.fromDb(t.db())).isEqualTo(t);
        }
        assertThat(Arrays.stream(NotificationType.values()).map(NotificationType::db).distinct())
                .hasSize(NotificationType.values().length);
        assertThatThrownBy(() -> NotificationType.fromDb("khong_co")).isInstanceOf(IllegalArgumentException.class);
    }
}
