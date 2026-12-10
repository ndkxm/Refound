package com.refound.item.domain;

import com.refound.common.Jpeg;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import javax.imageio.ImageIO;

/**
 * dHash 64 bit của ảnh (FR-MATCH-04, 04 §4.5): thu ảnh về lưới 9×8 ô xám (trung bình mỗi ô), mỗi bit là "ô trái
 * sáng hơn ô phải". Ảnh nén lại, đổi cỡ hay cắt nhẹ vẫn lệch ít bit; khác ảnh thì lệch khoảng 32 bit.
 */
public final class ImageHash {

    /** Lệch ≤ 10 trên 64 bit coi là cùng một ảnh. */
    public static final int MAX_DISTANCE = 10;

    private static final int W = 9;
    private static final int H = 8;

    private ImageHash() {}

    /** Hash của một ảnh JPEG, {@code null} nếu không giải mã được (ảnh hỏng thì chỉ không so được, không chặn đăng). */
    public static Long dhash(byte[] jpeg) {
        if (Jpeg.tooLarge(jpeg)) { // lớp thứ hai sau kiểm ở ItemService: không giải nén ảnh khổng lồ
            return null;
        }
        BufferedImage img;
        try {
            img = ImageIO.read(new ByteArrayInputStream(jpeg));
        } catch (IOException | RuntimeException e) {
            return null;
        }
        if (img == null || img.getWidth() < W || img.getHeight() < H) {
            return null;
        }
        return fromGray(grid(img));
    }

    /** Số bit khác nhau giữa hai hash. */
    public static int distance(long a, long b) {
        return Long.bitCount(a ^ b);
    }

    /** {@code gray[row][col]}, 8 hàng × 9 cột; bit đọc theo hàng, bit đầu tiên là bit cao nhất. */
    static long fromGray(int[][] gray) {
        long hash = 0;
        for (int r = 0; r < H; r++) {
            for (int c = 0; c < W - 1; c++) {
                hash = (hash << 1) | (gray[r][c] > gray[r][c + 1] ? 1 : 0);
            }
        }
        return hash;
    }

    /** Độ sáng trung bình của từng ô trong lưới 9×8 phủ toàn ảnh. */
    private static int[][] grid(BufferedImage img) {
        long[][] sum = new long[H][W];
        long[][] n = new long[H][W];
        int w = img.getWidth();
        int h = img.getHeight();
        for (int y = 0; y < h; y++) {
            int r = y * H / h;
            for (int x = 0; x < w; x++) {
                int c = x * W / w;
                int rgb = img.getRGB(x, y);
                sum[r][c] += (299L * ((rgb >> 16) & 0xFF) + 587L * ((rgb >> 8) & 0xFF) + 114L * (rgb & 0xFF)) / 1000;
                n[r][c]++;
            }
        }
        int[][] gray = new int[H][W];
        for (int r = 0; r < H; r++) {
            for (int c = 0; c < W; c++) {
                gray[r][c] = (int) (sum[r][c] / n[r][c]);
            }
        }
        return gray;
    }
}
