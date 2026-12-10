package com.refound.matching.application;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SearchQuotaTest {

    /** Đồng hồ chỉnh tay được. */
    static final class TestClock extends Clock {
        Instant now = Instant.parse("2026-12-10T08:00:00Z");

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public java.time.ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }
    }

    final TestClock clock = new TestClock();
    final SearchQuota quota = new SearchQuota(clock);
    final UUID a = UUID.randomUUID();

    @Test
    void thirtyCallsPerTenMinutesThenBlocked() {
        for (int i = 0; i < 30; i++) {
            assertThat(quota.tryAcquire(a)).as("lần %d", i + 1).isTrue();
        }
        assertThat(quota.tryAcquire(a)).isFalse();
        assertThat(quota.tryAcquire(UUID.randomUUID())).isTrue(); // người khác không bị ảnh hưởng
    }

    @Test
    void windowSlides() {
        for (int i = 0; i < 30; i++) {
            quota.tryAcquire(a);
            clock.now = clock.now.plusSeconds(10); // 30 lần trong 300 giây: 08:00:00 → 08:04:50
        }
        clock.now = Instant.parse("2026-12-10T08:09:59Z");
        assertThat(quota.tryAcquire(a)).isFalse(); // lần đầu (08:00:00) còn trong 10 phút
        clock.now = Instant.parse("2026-12-10T08:10:00Z");
        assertThat(quota.tryAcquire(a)).isTrue(); // đúng 10 phút: lần đầu vừa ra khỏi cửa sổ
        assertThat(quota.tryAcquire(a)).isFalse(); // lần 08:00:10 vẫn còn
        clock.now = clock.now.plus(Duration.ofSeconds(10));
        assertThat(quota.tryAcquire(a)).isTrue();
    }
}
