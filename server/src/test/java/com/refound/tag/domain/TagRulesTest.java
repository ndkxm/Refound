package com.refound.tag.domain;

import static org.assertj.core.api.Assertions.assertThat;

import com.refound.common.ApiException.FieldError;
import com.refound.common.GeoPoint;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class TagRulesTest {

    @Test
    void labelLengthCountsCodePoints() {
        assertThat(TagRules.validateLabel("V")).extracting(FieldError::field).containsExactly("label");
        assertThat(TagRules.validateLabel("Ví")).isEmpty();
        assertThat(TagRules.validateLabel("a".repeat(40))).isEmpty();
        assertThat(TagRules.validateLabel("a".repeat(41))).hasSize(1);
        assertThat(TagRules.validateLabel("🎒🔑")).isEmpty(); // 2 emoji = 2 ký tự, dù là 4 char UTF-16
        assertThat(TagRules.validateLabel(null)).hasSize(1);
    }

    @Test
    void scanNeedsMessageLocationOptional() {
        assertThat(TagRules.validateScan("Mình để ở phòng bảo vệ khu A", null)).isEmpty();
        assertThat(TagRules.validateScan("Ở thư viện", new GeoPoint(10.87, 106.80))).isEmpty();
        assertThat(TagRules.validateScan(null, null)).extracting(FieldError::field).containsExactly("message");
        assertThat(TagRules.validateScan("x".repeat(501), null)).extracting(FieldError::field)
                .containsExactly("message");
        assertThat(TagRules.validateScan("Ở đây", new GeoPoint(91, 0))).extracting(FieldError::field)
                .containsExactly("location");
    }

    @Test
    void rescanWaitTenMinutes() {
        Instant last = Instant.parse("2026-12-08T03:00:00Z");
        assertThat(TagRules.rescanWait(null, last)).isEmpty();
        // Quét lại sau 4 phút: còn chờ 6 phút. Đúng 10 phút hoặc hơn: được quét.
        assertThat(TagRules.rescanWait(last, last.plusSeconds(240))).contains(Duration.ofMinutes(6));
        assertThat(TagRules.rescanWait(last, last.plusSeconds(600))).isEmpty();
        assertThat(TagRules.rescanWait(last, last.plusSeconds(601))).isEmpty();
    }

    @Test
    void codeIsSixteenUrlSafeCharsAndRandom() {
        SecureRandom random = new SecureRandom();
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < 100; i++) {
            String code = TagCode.issue(random);
            assertThat(code).hasSize(16);
            assertThat(TagCode.isWellFormed(code)).isTrue();
            seen.add(code);
        }
        assertThat(seen).hasSize(100);
    }

    @Test
    void wellFormedRejectsForeignQr() {
        assertThat(TagCode.isWellFormed(null)).isFalse();
        assertThat(TagCode.isWellFormed("abc")).isFalse();
        assertThat(TagCode.isWellFormed("https://evil.com/")).isFalse();
        assertThat(TagCode.isWellFormed("AAAAAAAAAAAAAAA=")).isFalse();
        assertThat(TagCode.isWellFormed("Ab-_0123456789xy")).isTrue();
    }
}
