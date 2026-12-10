package com.refound.matching.application;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * Mỗi người tối đa {@link #MAX} lần {@code /search} phải gọi Gemini (câu tìm chưa có trong cache) trong {@link #WINDOW}
 * trượt. Không giới hạn thì một tài khoản đốt hết hạn mức Gemini, bộ ngắt {@link AiCircuit} mở và tìm bằng ảnh tắt với
 * mọi người. shortcut: đếm trong bộ nhớ, đủ cho một instance trên Render; chạy nhiều instance thì chuyển sang bảng.
 */
@Component
public class SearchQuota {

    static final int MAX = 30;
    static final Duration WINDOW = Duration.ofMinutes(10);

    private final Clock clock;
    private final Map<UUID, Deque<Instant>> calls = new HashMap<>();

    public SearchQuota(Clock clock) {
        this.clock = clock;
    }

    /** Ghi một lần gọi nếu còn hạn mức; false nếu đã đủ {@link #MAX} lần trong cửa sổ. */
    public synchronized boolean tryAcquire(UUID userId) {
        Instant now = clock.instant();
        calls.values().removeIf(q -> prune(q, now)); // dọn người đã im lặng quá cửa sổ để map không lớn mãi
        Deque<Instant> q = calls.computeIfAbsent(userId, k -> new ArrayDeque<>());
        if (q.size() >= MAX) {
            return false;
        }
        q.addLast(now);
        return true;
    }

    /** Bỏ các lần đã ra khỏi cửa sổ; true nếu không còn lần nào. */
    private static boolean prune(Deque<Instant> q, Instant now) {
        Instant cutoff = now.minus(WINDOW);
        while (!q.isEmpty() && !q.peekFirst().isAfter(cutoff)) {
            q.pollFirst();
        }
        return q.isEmpty();
    }
}
