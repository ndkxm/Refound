package com.refound.item.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.List;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;

/** Đáp án tính tay trên ảnh trắng 100×50: tọa độ 0–1 nhân với 100 (ngang) và 50 (dọc), nét theo cạnh dài 100. */
class CoverPainterTest {

    static byte[] white(int w, int h) throws IOException {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, w, h);
        g.dispose();
        return ImageHashTest.jpeg(img, 0.9f);
    }

    static BufferedImage paint(int w, int h, CoverMark... marks) throws IOException {
        byte[] out = CoverPainter.paint(white(w, h), List.of(marks), 0.8f);
        assertThat(out).isNotNull();
        return ImageIO.read(new ByteArrayInputStream(out));
    }

    static boolean dark(BufferedImage img, int x, int y) {
        return gray(img, x, y) < 40;
    }

    static boolean light(BufferedImage img, int x, int y) {
        return gray(img, x, y) > 215;
    }

    static int gray(BufferedImage img, int x, int y) {
        int rgb = img.getRGB(x, y);
        return ((rgb >> 16 & 0xFF) + (rgb >> 8 & 0xFF) + (rgb & 0xFF)) / 3;
    }

    @Test
    void rectCoversLeftHalfOnAnySize() throws IOException {
        BufferedImage full = paint(100, 50, CoverMark.rect(0, 0, 0.5, 1)); // x < 50 đen
        assertThat(full.getWidth()).isEqualTo(100);
        assertThat(dark(full, 10, 25)).isTrue();
        assertThat(dark(full, 45, 5)).isTrue();
        assertThat(light(full, 56, 25)).isTrue();
        assertThat(light(full, 90, 45)).isTrue();

        BufferedImage thumb = paint(50, 25, CoverMark.rect(0, 0, 0.5, 1)); // cùng nét, bản nhỏ: x < 25 đen
        assertThat(dark(thumb, 5, 12)).isTrue();
        assertThat(light(thumb, 45, 12)).isTrue();
    }

    @Test
    void penStrokeHasRoundCapsAndWidthFromLongSide() throws IOException {
        // độ dày 0,1 × 100 = 10 px, từ (20, 25) đến (80, 25): phủ y 20–30, đầu tròn bán kính 5
        BufferedImage img = paint(100, 50, CoverMark.pen(0.1, new double[] {0.2, 0.5}, new double[] {0.8, 0.5}));
        assertThat(dark(img, 50, 25)).isTrue();
        assertThat(dark(img, 50, 22)).isTrue();
        assertThat(dark(img, 17, 25)).isTrue(); // trong đầu tròn
        assertThat(light(img, 50, 36)).isTrue();
        assertThat(light(img, 10, 25)).isTrue(); // ngoài đầu tròn 10 px
        assertThat(light(img, 90, 25)).isTrue();
    }

    @Test
    void singleTouchIsADot() throws IOException {
        // chấm đường kính 0,2 × 100 = 20 px tại (50, 25)
        BufferedImage img = paint(100, 50, CoverMark.pen(0.2, new double[] {0.5, 0.5}));
        assertThat(dark(img, 50, 25)).isTrue();
        assertThat(dark(img, 56, 25)).isTrue();
        assertThat(light(img, 66, 25)).isTrue();
        assertThat(light(img, 50, 42)).isTrue();
    }

    @Test
    void notAJpegGivesNull() {
        assertThat(CoverPainter.paint(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2},
                List.of(CoverMark.rect(0, 0, 1, 1)), 0.8f)).isNull();
    }

    @Test
    void markValidation() {
        assertThat(CoverMark.rect(0, 0, 1, 1).valid()).isTrue();
        assertThat(CoverMark.rect(0.6, 0, 0.5, 1).valid()).isFalse(); // tràn mép phải
        assertThat(CoverMark.rect(0, 0, 0, 1).valid()).isFalse();
        assertThat(CoverMark.pen(0.03, new double[] {0, 1}).valid()).isTrue();
        assertThat(CoverMark.pen(0.02, new double[] {0.5, 0.5}).valid()).isFalse(); // mỏng hơn 3%
        assertThat(CoverMark.pen(0.21, new double[] {0.5, 0.5}).valid()).isFalse();
        assertThat(CoverMark.pen(0.05, new double[] {1.2, 0.5}).valid()).isFalse();
        assertThat(CoverMark.pen(0.05, new double[] {0.5}).valid()).isFalse();
        assertThat(CoverMark.pen(0.05).valid()).isFalse();
        assertThat(new CoverMark("blur", 0, 0, 1, 1, null).valid()).isFalse();
    }
}
