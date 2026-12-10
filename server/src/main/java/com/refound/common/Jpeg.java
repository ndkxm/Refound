package com.refound.common;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Iterator;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

/** Nhận diện JPEG bằng byte đầu ({@code FF D8 FF}); không tin {@code Content-Type} do app gửi. */
public final class Jpeg {

    /** Cạnh dài tối đa server nhận; app thu ảnh về 1024 px (ADR-14), để dư gấp đôi. */
    public static final int MAX_SIDE = 2048;

    private Jpeg() {}

    public static boolean isJpeg(byte[] b) {
        return b != null && b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF;
    }

    /**
     * Header khai cạnh lớn hơn {@link #MAX_SIDE}. Chỉ đọc header, không giải nén: JPEG trắng 750 KB có thể khai
     * 8000×8000, giải nén ra 64–256 MB và làm server 512 MB hết bộ nhớ. Header không đọc được thì trả false:
     * ImageIO cũng không giải nén được ảnh đó.
     */
    public static boolean tooLarge(byte[] b) {
        if (b == null) {
            return false;
        }
        try (ImageInputStream in = ImageIO.createImageInputStream(new ByteArrayInputStream(b))) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(in);
            if (!readers.hasNext()) {
                return false;
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(in, true, true);
                return reader.getWidth(0) > MAX_SIDE || reader.getHeight(0) > MAX_SIDE;
            } finally {
                reader.dispose();
            }
        } catch (IOException | RuntimeException e) {
            return false;
        }
    }
}
