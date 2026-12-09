package com.refound.item.application;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * HMAC-SHA256 của họ tên, 4 ký tự cuối đã chuẩn hóa (13.4, BR-16). Có khóa nên lộ CSDL không dò ngược được dù 4 số
 * chỉ có 10.000 khả năng. Không đổi khóa sau khi chạy thật: không còn chữ gốc để băm lại.
 */
@Component
public class IdentityHasher {

    private final SecretKeySpec key;

    public IdentityHasher(@Value("${refound.identity.hmac-key}") String key) {
        byte[] bytes = key.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            // như JWT_SECRET: dừng lúc khởi động thay vì băm bằng khóa yếu hoặc rỗng
            throw new IllegalStateException("IDENTITY_HMAC_KEY phải dài ít nhất 32 byte");
        }
        this.key = new SecretKeySpec(bytes, "HmacSHA256");
    }

    /** @param normalized chuỗi đã qua {@code IdentityNormalizer}; null → null */
    public byte[] hash(String normalized) {
        if (normalized == null) {
            return null;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(key);
            return mac.doFinal(normalized.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e); // HmacSHA256 luôn có trong JDK
        }
    }
}
