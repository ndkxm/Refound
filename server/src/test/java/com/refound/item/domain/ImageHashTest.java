package com.refound.item.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;
import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import org.junit.jupiter.api.Test;

public class ImageHashTest {

    /**
     * Tính tay: hàng 0 giảm dần 9 → 1 nên 8 so sánh đều "trái sáng hơn" → 8 bit 1; 7 hàng còn lại tăng dần → bit 0.
     * Bit đọc theo hàng, bit đầu là bit cao nhất → 0xFF00_0000_0000_0000.
     */
    @Test
    void fromGrayHandExample() {
        int[][] g = new int[8][9];
        for (int c = 0; c < 9; c++) {
            g[0][c] = 9 - c;
            for (int r = 1; r < 8; r++) {
                g[r][c] = c;
            }
        }
        assertThat(ImageHash.fromGray(g)).isEqualTo(0xFF00_0000_0000_0000L);
    }

    /** Bằng nhau không phải "sáng hơn": ảnh một màu → 0. */
    @Test
    void flatImageIsZero() {
        assertThat(ImageHash.fromGray(new int[8][9])).isZero();
    }

    @Test
    void distanceCountsDifferentBits() {
        assertThat(ImageHash.distance(0b1011L, 0b0001L)).isEqualTo(2);
        assertThat(ImageHash.distance(-1L, 0L)).isEqualTo(64);
    }

    /** Cùng ảnh nhưng thu nhỏ và nén lại (như app gửi bản 512 và 1024) vẫn gần; ảnh khác thì xa. */
    @Test
    void resizedRecompressedStaysCloseOtherImageFar() throws IOException {
        BufferedImage a = scene(512, 384, false);
        long original = ImageHash.dhash(jpeg(a, 0.9f));
        long smaller = ImageHash.dhash(jpeg(scale(a, 300, 225), 0.5f));
        long other = ImageHash.dhash(jpeg(scene(512, 384, true), 0.9f));

        assertThat(ImageHash.distance(original, smaller)).isLessThanOrEqualTo(ImageHash.MAX_DISTANCE);
        assertThat(ImageHash.distance(original, other)).isGreaterThan(ImageHash.MAX_DISTANCE);
    }

    @Test
    void undecodableIsNull() {
        assertThat(ImageHash.dhash(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 1, 2, 3})).isNull();
    }

    /** Ảnh mẫu có vài mảng sáng tối; {@code flipped} lật ngang để ra ảnh khác hẳn. */
    public static BufferedImage scene(int w, int h, boolean flipped) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        for (int x = 0; x < w; x++) {
            int v = flipped ? 255 * x / w : 255 - 255 * x / w;
            g.setColor(new Color(v, v / 2, 255 - v));
            g.drawLine(x, 0, x, h);
        }
        g.setColor(Color.WHITE);
        g.fillOval(flipped ? w / 2 : w / 8, h / 4, w / 3, h / 2);
        g.setColor(Color.BLACK);
        g.fillRect(flipped ? w / 8 : w / 2, h / 6, w / 4, h / 3);
        g.dispose();
        return img;
    }

    static BufferedImage scale(BufferedImage src, int w, int h) {
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.drawImage(src, 0, 0, w, h, null);
        g.dispose();
        return out;
    }

    public static byte[] jpeg(BufferedImage img, float quality) throws IOException {
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpeg");
        ImageWriter writer = writers.next();
        ImageWriteParam param = writer.getDefaultWriteParam();
        param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
        param.setCompressionQuality(quality);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (MemoryCacheImageOutputStream stream = new MemoryCacheImageOutputStream(out)) {
            writer.setOutput(stream);
            writer.write(null, new IIOImage(img, null, null), param);
        } finally {
            writer.dispose();
        }
        return out.toByteArray();
    }
}
