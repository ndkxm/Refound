package com.refound.tag.domain;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.regex.Pattern;

/**
 * Mã in trong QR của nhãn ({@code refound://tag/<code>}): ngẫu nhiên 96 bit, 16 ký tự base64url. Đủ dài để không đoán
 * được nhãn của người khác; ngắn để QR thưa, in nhỏ vẫn quét được.
 */
public final class TagCode {

    static final int BYTES = 12;
    private static final Pattern FORMAT = Pattern.compile("^[A-Za-z0-9_-]{16}$");

    private TagCode() {}

    public static String issue(SecureRandom random) {
        byte[] bytes = new byte[BYTES];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** Kiểm dạng trước khi tra DB: chuỗi lạ từ QR bất kỳ trả 404 luôn. */
    public static boolean isWellFormed(String code) {
        return code != null && FORMAT.matcher(code).matches();
    }
}
