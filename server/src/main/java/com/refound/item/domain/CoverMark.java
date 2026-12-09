package com.refound.item.domain;

import java.util.List;

/**
 * Một nét che ảnh giấy tờ (13.2), tọa độ theo tỉ lệ 0–1 của ảnh nên vẽ được lên cả bản lớn lẫn bản nhỏ.
 * {@code pen}: {@code width} là độ dày theo cạnh dài ảnh, {@code points} là các điểm {@code [x, y]}.
 * {@code rect}: góc trên trái ({@code x}, {@code y}) cùng {@code width}, {@code height}.
 */
public record CoverMark(String kind, double x, double y, double width, double height, List<double[]> points) {

    /** Nét mỏng nhất 3% cạnh dài (như app) để không để lại khe hở; dày nhất 20%. */
    public static final double MIN_PEN = 0.03;
    public static final double MAX_PEN = 0.2;
    public static final int MAX_POINTS = 2000;
    private static final double EPS = 1e-6;

    public static CoverMark pen(double width, double[]... points) {
        return new CoverMark("pen", 0, 0, width, 0, List.of(points));
    }

    public static CoverMark rect(double x, double y, double width, double height) {
        return new CoverMark("rect", x, y, width, height, null);
    }

    public boolean valid() {
        if ("rect".equals(kind)) {
            return unit(x) && unit(y) && width > 0 && height > 0 && x + width <= 1 + EPS && y + height <= 1 + EPS;
        }
        if (!"pen".equals(kind) || width < MIN_PEN - EPS || width > MAX_PEN + EPS || points == null
                || points.isEmpty() || points.size() > MAX_POINTS) {
            return false;
        }
        return points.stream().allMatch(p -> p != null && p.length == 2 && unit(p[0]) && unit(p[1]));
    }

    private static boolean unit(double v) {
        return v >= -EPS && v <= 1 + EPS;
    }
}
