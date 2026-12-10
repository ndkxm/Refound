package com.refound.common;

import static org.assertj.core.api.Assertions.assertThat;

import com.refound.item.domain.ImageHashTest;
import java.awt.image.BufferedImage;
import java.io.IOException;
import org.junit.jupiter.api.Test;

public class JpegTest {

    public static byte[] blank(int w, int h) throws IOException {
        return ImageHashTest.jpeg(new BufferedImage(w, h, BufferedImage.TYPE_BYTE_GRAY), 0.8f);
    }

    @Test
    void sideUpToLimitIsAccepted() throws Exception {
        assertThat(Jpeg.tooLarge(blank(2048, 10))).isFalse(); // đúng bằng MAX_SIDE
        assertThat(Jpeg.tooLarge(blank(1024, 768))).isFalse(); // cỡ app gửi (ADR-14)
    }

    @Test
    void sideOverLimitIsRejectedWithoutDecoding() throws Exception {
        assertThat(Jpeg.tooLarge(blank(2049, 10))).isTrue();
        assertThat(Jpeg.tooLarge(blank(10, 3000))).isTrue();
    }

    /** Ảnh 8000×8000 nén chỉ ~750 KB, dưới giới hạn 1 MB, nhưng giải nén ra 64 MB. */
    @Test
    void decompressionBombUnderOneMegabyteIsRejected() throws Exception {
        byte[] bomb = blank(8000, 8000);
        assertThat(bomb.length).isLessThan(1024 * 1024);
        assertThat(Jpeg.tooLarge(bomb)).isTrue();
    }

    @Test
    void unreadableHeaderIsNotTooLarge() {
        assertThat(Jpeg.tooLarge(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 1, 2, 3})).isFalse();
        assertThat(Jpeg.tooLarge(null)).isFalse();
    }
}
