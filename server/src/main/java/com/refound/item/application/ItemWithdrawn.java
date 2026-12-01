package com.refound.item.application;

import java.util.UUID;

/**
 * Tin thôi nhận claim vì tác giả đóng (I7), xóa (I13), admin gỡ (I12) hoặc hết hạn (I8). Phát trong transaction đổi
 * tin; module claim nghe đồng bộ, cùng transaction, để kết thúc các claim {@code submitted} (C4b): hết hạn thì
 * {@code cancelled}, còn lại {@code rejected}.
 */
public record ItemWithdrawn(UUID itemId, Reason reason) {

    public enum Reason {
        CLOSED,
        DELETED,
        REMOVED,
        EXPIRED
    }
}
