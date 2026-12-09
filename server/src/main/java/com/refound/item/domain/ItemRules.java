package com.refound.item.domain;

import com.refound.common.ApiException.FieldError;
import com.refound.common.GeoPoint;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Luật dữ liệu của một tin (I1, BR-13, ADR-14), hàm thuần, dùng cho cả tạo và sửa. Trả mọi lỗi một lượt để app
 * hiện cạnh từng ô. Độ dài đếm theo code point như {@code char_length} của Postgres (emoji là 1 ký tự), để không có
 * chuỗi nào qua được đây mà vẫn vi phạm CHECK của DB.
 */
public final class ItemRules {

    public static final int MAX_IMAGES = 4;
    /** Đồng hồ máy người dùng có thể nhanh hơn server vài phút. */
    static final Duration CLOCK_SKEW = Duration.ofMinutes(10);

    private ItemRules() {}

    /** Nội dung một tin sau khi đã bỏ khoảng trắng đầu cuối. {@code type}, {@code category} null nghĩa là thiếu/sai. */
    public record Draft(
            ItemType type,
            String category,
            String description,
            Instant happenedAt,
            GeoPoint location,
            Integer radiusM,
            String question,
            String answer) {}

    /**
     * @param categoryExists {@code category} có trong bảng {@code categories}
     * @param sensitive danh mục nhạy cảm (BR-08)
     * @param imageCount số ảnh của tin (sau khi tạo/sửa)
     */
    public static List<FieldError> validate(
            Draft d, boolean categoryExists, boolean sensitive, int imageCount, Instant now) {
        List<FieldError> errors = new ArrayList<>();
        if (d.type() == null) {
            errors.add(new FieldError("type", "Loại tin phải là lost hoặc found"));
        }
        if (d.category() == null || !categoryExists) {
            errors.add(new FieldError("category", "Danh mục không hợp lệ"));
        }
        length(errors, "description", d.description(), 5, 1000, "Mô tả dài 5–1000 ký tự");
        if (d.happenedAt() == null) {
            errors.add(new FieldError("happenedAt", "Thiếu thời điểm"));
        } else if (d.happenedAt().isAfter(now.plus(CLOCK_SKEW))) {
            errors.add(new FieldError("happenedAt", "Thời điểm không được ở tương lai"));
        }
        if (d.location() == null || !d.location().isValid()) {
            errors.add(new FieldError("location", "Vị trí không hợp lệ"));
        }
        if (imageCount > MAX_IMAGES) {
            errors.add(new FieldError("full", "Tối đa " + MAX_IMAGES + " ảnh"));
        }
        if (d.type() == ItemType.LOST) {
            if (d.radiusM() == null || d.radiusM() < 50 || d.radiusM() > 2000) {
                errors.add(new FieldError("radiusM", "Bán kính khu vực mất phải từ 50 đến 2000 m"));
            }
            if (d.question() != null || d.answer() != null) { // BR-13: tin mất công khai, không có câu hỏi kín
                errors.add(new FieldError("question", "Tin mất không có câu hỏi xác minh"));
            }
            if (sensitive && imageCount > 0) { // BR-08, ADR-14
                errors.add(new FieldError("full", "Tin mất giấy tờ, thẻ không được kèm ảnh"));
            }
        } else if (d.type() == ItemType.FOUND) {
            if (d.radiusM() != null) {
                errors.add(new FieldError("radiusM", "Tin nhặt được không có bán kính"));
            }
            if (imageCount < 1) {
                errors.add(new FieldError("full", "Tin nhặt được cần ít nhất 1 ảnh"));
            }
            length(errors, "question", d.question(), 5, 200, "Câu hỏi xác minh dài 5–200 ký tự");
            length(errors, "answer", d.answer(), 1, 200, "Đáp án dài 1–200 ký tự");
        }
        return errors;
    }

    /**
     * Họ tên và số trên giấy tờ người dùng nhập (13.4), đã qua {@link #clean}. Cả hai null là xóa nhận diện đã lưu.
     */
    public record Identity(String fullName, String suffix) {

        public boolean isEmpty() {
            return fullName == null && suffix == null;
        }
    }

    static final int MAX_NAME = 100;
    static final int MAX_SUFFIX_INPUT = 40;
    static final int MAX_COVER_MARKS = 200;

    /** Mỗi ảnh hiện ra phải có ít nhất một nét che. */
    private static boolean validCover(List<CoverMark> marks) {
        return marks != null && !marks.isEmpty() && marks.size() <= MAX_COVER_MARKS
                && marks.stream().allMatch(m -> m != null && m.valid());
    }

    /**
     * Luật D15 cho tin giấy tờ (13.2, 13.4), tách khỏi {@link #validate} vì chỉ tạo tin mới gửi bản che.
     *
     * @param publicImages người nhặt chọn hiện bản đã vẽ che
     * @param covers nét che của từng ảnh, phần tử thứ i ứng với ảnh i; rỗng là không gửi, {@code null} khi sửa tin
     *     (bản che đã có từ lúc tạo, không kiểm lại)
     * @param identity null là không gửi
     */
    public static List<FieldError> validateSensitive(ItemType type, boolean sensitive, boolean publicImages,
            int imageCount, List<List<CoverMark>> covers, Identity identity) {
        List<FieldError> errors = new ArrayList<>();
        if (publicImages && (type != ItemType.FOUND || !sensitive)) {
            errors.add(new FieldError("publicImages", "Chỉ tin nhặt được giấy tờ, thẻ mới chọn hiện ảnh"));
        } else if (covers == null) {
            // sửa tin: không gửi lại nét che
        } else if (publicImages && covers.size() != imageCount) {
            errors.add(new FieldError("covers", "Mỗi ảnh cần được vẽ che"));
        } else if (!publicImages && !covers.isEmpty()) {
            errors.add(new FieldError("covers", "Chỉ gửi nét che khi chọn hiện ảnh"));
        } else if (!covers.stream().allMatch(ItemRules::validCover)) {
            errors.add(new FieldError("covers", "Nét che không hợp lệ"));
        }
        if (identity == null || identity.isEmpty()) {
            return errors;
        }
        if (!sensitive) {
            errors.add(new FieldError("identity", "Chỉ tin giấy tờ, thẻ mới có thông tin nhận diện"));
            return errors;
        }
        String name = identity.fullName();
        if (name != null && (name.codePointCount(0, name.length()) > MAX_NAME || IdentityNormalizer.name(name) == null)) {
            errors.add(new FieldError("identity.fullName", "Họ tên tối đa " + MAX_NAME + " ký tự và cần có chữ cái"));
        }
        String suffix = identity.suffix();
        if (suffix != null && (suffix.length() > MAX_SUFFIX_INPUT || IdentityNormalizer.suffix(suffix) == null)) {
            errors.add(new FieldError("identity.suffix", "Cần ít nhất " + IdentityNormalizer.SUFFIX_LENGTH
                    + " chữ hoặc số cuối trên thẻ"));
        }
        return errors;
    }

    /** Bỏ khoảng trắng đầu cuối và ký tự NUL (Postgres từ chối U+0000 trong text); chuỗi rỗng coi như không gửi. */
    public static String clean(String s) {
        if (s == null) {
            return null;
        }
        String stripped = s.replace("\u0000", "").strip();
        return stripped.isEmpty() ? null : stripped;
    }

    /** Cho {@code PATCH}: null là không sửa; có gửi thì bỏ NUL và khoảng trắng đầu cuối, rỗng vẫn giữ để báo lỗi độ dài. */
    public static String normalize(String s) {
        return s == null ? null : s.replace("\u0000", "").strip();
    }

    private static void length(List<FieldError> errors, String field, String value, int min, int max, String message) {
        int n = value == null ? 0 : value.codePointCount(0, value.length());
        if (n < min || n > max) {
            errors.add(new FieldError(field, message));
        }
    }
}
