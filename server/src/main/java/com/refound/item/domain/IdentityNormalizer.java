package com.refound.item.domain;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Chuẩn hóa họ tên và số trên giấy tờ trước khi băm (13.4), hàm thuần: hai người gõ cùng một tên theo cách khác nhau
 * (hoa thường, dấu, khoảng trắng, NFC/NFD) phải ra cùng một chuỗi thì HMAC mới trùng.
 */
public final class IdentityNormalizer {

    public static final int SUFFIX_LENGTH = 4;

    private IdentityNormalizer() {}

    /** Bỏ dấu, {@code Đ → D}, viết hoa, chỉ giữ {@code A–Z} cách nhau một dấu cách; không còn chữ nào → null. */
    public static String name(String raw) {
        if (raw == null) {
            return null;
        }
        String s = Normalizer.normalize(raw, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .replace('Đ', 'D').replace('đ', 'd').toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z]+", " ").strip();
        return s.isEmpty() ? null : s;
    }

    /** {@value #SUFFIX_LENGTH} chữ hoặc số cuối, viết hoa, bỏ ký tự khác; ít hơn thế → null. */
    public static String suffix(String raw) {
        if (raw == null) {
            return null;
        }
        String s = raw.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
        return s.length() < SUFFIX_LENGTH ? null : s.substring(s.length() - SUFFIX_LENGTH);
    }
}
