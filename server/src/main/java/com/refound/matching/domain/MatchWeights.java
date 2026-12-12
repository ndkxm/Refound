package com.refound.matching.domain;

/**
 * Tham số của công thức điểm khớp (04 §4.2), đo ở H01 trên bộ mẫu P0-13. Hai bộ vì hai luồng embed khác nhau: đối chiếu
 * nền so tài liệu với tài liệu, tìm kiếm so câu truy vấn với tài liệu, cosine lệch nhau khoảng 0,05.
 * Kiểm tra ngay khi tạo, và bean ở {@code MatchingConfig} tạo lúc khởi động, nên cấu hình sai làm server không lên
 * thay vì chấm điểm sai âm thầm.
 *
 * @param lambdaM λ, mét: ra ngoài bán kính λ mét thì {@code s_d} còn e⁻¹ ≈ 0,37
 * @param tauH τ, giờ: nhặt sau τ giờ thì {@code s_t} còn e⁻¹ ≈ 0,37
 */
public record MatchWeights(
        double wv,
        double wd,
        double wt,
        double wc,
        double c0,
        double c1,
        double lambdaM,
        double tauH,
        double storeThreshold,
        double notifyThreshold) {

    /**
     * Đối chiếu nền và báo khớp: chọn 12/12/2026 bằng mô phỏng nhiều kịch bản (04 §4.6). Danh mục chỉ 0,05 vì tên danh mục
     * đã nằm trong chữ được embed, và người dùng hay chọn lệch.
     */
    public static final MatchWeights DEFAULT = new MatchWeights(0.50, 0.20, 0.25, 0.05, 0.80, 0.95, 300, 72, 0.50, 0.70);

    /** {@code /search}: c0 ≈ p50 cosine cặp sai (0,70), c1 ≈ p90 cặp đúng (0,958). Chỉ xếp hạng, không dùng hai ngưỡng. */
    public static final MatchWeights SEARCH = new MatchWeights(0.50, 0.20, 0.15, 0.15, 0.70, 0.95, 300, 72, 0.45, 0.65);

    private static final double EPSILON = 1e-9;

    public MatchWeights {
        for (double w : new double[] {wv, wd, wt, wc}) {
            require(w >= 0 && w <= 1, "mỗi trọng số phải trong [0, 1]");
        }
        require(Math.abs(wv + wd + wt + wc - 1) < EPSILON, "tổng trọng số phải bằng 1");
        require(c0 >= 0 && c0 < c1 && c1 <= 1, "cần 0 ≤ c0 < c1 ≤ 1");
        require(lambdaM > 0 && tauH > 0, "λ và τ phải dương");
        require(storeThreshold >= 0 && storeThreshold <= notifyThreshold && notifyThreshold <= 1,
                "cần 0 ≤ ngưỡng lưu ≤ ngưỡng thông báo ≤ 1");
    }

    private static void require(boolean ok, String message) {
        if (!ok) {
            throw new IllegalArgumentException("MatchWeights sai: " + message);
        }
    }
}
