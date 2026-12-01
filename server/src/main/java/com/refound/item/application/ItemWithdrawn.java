package com.refound.item.application;

import java.util.UUID;

/**
 * Tin thôi nhận claim vì tác giả đóng (I7), xóa (I13) hoặc admin gỡ (I12). Phát trong transaction đổi tin; module
 * claim nghe đồng bộ, cùng transaction, để từ chối các claim {@code submitted} (C4b). Hết hạn (I8) thêm ở P1-14.
 */
public record ItemWithdrawn(UUID itemId, Reason reason) {

    public enum Reason {
        CLOSED,
        DELETED,
        REMOVED
    }
}
