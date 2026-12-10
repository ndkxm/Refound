package com.refound.tag.domain;

import com.refound.common.ApiException.FieldError;
import com.refound.common.GeoPoint;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** Quy tắc nhãn QR (FR-TAG-01), khớp CHECK của bảng {@code tags}, {@code tag_scans}. */
public final class TagRules {

    public static final int LABEL_MIN = 2;
    public static final int LABEL_MAX = 40;
    public static final int MESSAGE_MAX = 500;
    /** Mỗi người tối đa ngần này nhãn, chặn tạo nhãn hàng loạt. */
    public static final int MAX_TAGS = 20;
    /** Một người quét lại cùng một nhãn phải cách lần trước ngần này, chặn spam chủ nhãn. */
    public static final Duration RESCAN_WINDOW = Duration.ofMinutes(10);
    /**
     * Người quét gửi tối đa ngần này tin (kể cả lời nhắn lúc quét) khi chủ chưa trả lời. Chủ không thấy người quét là
     * ai nên không chặn được; không giới hạn thì người quét nhắn quấy rối mãi.
     */
    public static final int MAX_UNANSWERED = 5;

    private TagRules() {}

    /** Đếm theo code point như {@code char_length} của Postgres (emoji là một ký tự). */
    public static List<FieldError> validateLabel(String label) {
        int n = length(label);
        return n < LABEL_MIN || n > LABEL_MAX
                ? List.of(new FieldError("label", "Tên nhãn dài " + LABEL_MIN + "–" + LABEL_MAX + " ký tự"))
                : List.of();
    }

    /** {@code location} null là người quét không gửi vị trí (được phép). */
    public static List<FieldError> validateScan(String message, GeoPoint location) {
        List<FieldError> errors = new ArrayList<>();
        int n = length(message);
        if (n < 1 || n > MESSAGE_MAX) {
            errors.add(new FieldError("message", "Lời nhắn dài 1–" + MESSAGE_MAX + " ký tự"));
        }
        if (location != null && !location.isValid()) {
            errors.add(new FieldError("location", "Vị trí không hợp lệ"));
        }
        return errors;
    }

    /** Còn phải chờ bao lâu mới được quét lại; rỗng là quét được ngay. {@code lastScan} null là chưa quét lần nào. */
    public static Optional<Duration> rescanWait(Instant lastScan, Instant now) {
        if (lastScan == null) {
            return Optional.empty();
        }
        Duration wait = Duration.between(now, lastScan.plus(RESCAN_WINDOW));
        return wait.isPositive() ? Optional.of(wait) : Optional.empty();
    }

    private static int length(String s) {
        return s == null ? 0 : s.codePointCount(0, s.length());
    }
}
