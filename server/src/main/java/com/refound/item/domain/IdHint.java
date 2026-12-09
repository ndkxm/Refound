package com.refound.item.domain;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Gợi ý che bớt công khai của tin giấy tờ (13.3), hàm thuần: chữ cái đầu mỗi từ của họ tên, giữ dấu, nối {@code ***}.
 * Độ dài cố định để không lộ số ký tự; không có ký tự nào của số trên thẻ.
 */
public final class IdHint {

    private IdHint() {}

    /** {@code "Nguyễn Đức Kiên" → "N*** Đ*** K***"}; không có từ nào bắt đầu bằng chữ cái → null. */
    public static String of(String fullName) {
        if (fullName == null) {
            return null;
        }
        List<String> parts = new ArrayList<>();
        for (String word : Normalizer.normalize(fullName, Normalizer.Form.NFC).strip().split("\\s+")) {
            if (!word.isEmpty() && Character.isLetter(word.codePointAt(0))) {
                parts.add(new String(Character.toChars(word.codePointAt(0))).toUpperCase(Locale.ROOT) + "***");
            }
        }
        return parts.isEmpty() ? null : String.join(" ", parts);
    }
}
