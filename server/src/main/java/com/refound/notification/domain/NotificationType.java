package com.refound.notification.domain;

import com.refound.auth.domain.NotificationPrefs;

/**
 * Loại thông báo (FR-NOTI-01): mã lưu ở cột {@code type}, nhóm bật/tắt trong {@code notification_prefs} (FR-NOTI-03),
 * chữ hiện cho người dùng và màn app mở khi chạm. Chữ cố định, không chép nội dung tin, để thông báo hiện trên màn khóa
 * không lộ gì (BR-04); riêng push tin nhắn của claim có tên người gửi ({@code NotificationService.pushChat}). Loại đối chiếu, chat, hết hạn thêm ở P1-02/P1-12, P1-09, P1-14.
 */
public enum NotificationType {
    CLAIM_SUBMITTED("claim_submitted", Group.CLAIM, "Có yêu cầu nhận đồ",
            "Có người nói món đồ bạn nhặt được là của họ. Mở để xem câu trả lời."),
    CLAIM_ACCEPTED("claim_accepted", Group.CLAIM, "Yêu cầu được chấp nhận",
            "Người nhặt được đã xác nhận bạn là chủ. Mở để hẹn nhận lại đồ."),
    CLAIM_REJECTED("claim_rejected", Group.CLAIM, "Yêu cầu không được chấp nhận", "Mở để xem lý do."),
    CLAIM_WITHDRAWN("claim_withdrawn", Group.CLAIM, "Yêu cầu đã được rút",
            "Người gửi đã rút yêu cầu nhận món đồ bạn nhặt được."),
    MATCH_FOUND("match_found", Group.MATCH, "Có món giống đồ bạn mất", "Mở để xem món có thể khớp."),
    /** Chiều ngược của {@link #MATCH_FOUND}, gửi chủ tin nhặt; {@code payload.id} là tin nhặt. */
    MATCH_FOUND_FINDER("match_found_finder", Group.MATCH, "Có người có thể đang tìm món bạn nhặt",
            "Có tin báo mất giống món bạn nhặt được. Mở để xem."),
    HANDOVER_DONE("handover_done", Group.CLAIM, "Đã bàn giao xong", "Món đồ đã được trả lại cho chủ."),
    FOUND_REPORTED("found_reported", Group.MATCH, "Có người báo nhặt được đồ của bạn",
            "Mở để xem món họ nhặt được và gửi yêu cầu nhận lại."),
    CLAIM_EXPIRED("claim_expired", Group.CLAIM, "Yêu cầu đã tự hủy",
            "Yêu cầu nhận đồ đã tự hủy vì không có hoạt động trong 7 ngày hoặc tin đã hết hạn."),
    ITEM_EXPIRING("item_expiring", Group.EXPIRY, "Tin sắp hết hạn",
            "Tin của bạn sẽ tự ẩn sau 3 ngày nữa nếu không có hoạt động. Mở tin để cập nhật nếu vẫn cần."),
    ITEM_EXPIRED("item_expired", Group.EXPIRY, "Tin đã hết hạn",
            "Tin đã ẩn sau 30 ngày không có hoạt động. Mở tin để gia hạn nếu vẫn cần."),
    CHAT_MESSAGE("chat_message", Group.CHAT, "Tin nhắn mới", "Bạn có tin nhắn mới về món đồ đang hẹn trả."),
    /** Có người quét nhãn QR của mình (FR-TAG-01); {@code payload.id} là nhãn. Bật/tắt chung với nhóm đối chiếu. */
    TAG_SCANNED("tag_scanned", Group.MATCH, "Có người quét nhãn QR của bạn",
            "Có thể ai đó đã nhặt được đồ của bạn. Mở để đọc lời nhắn."),
    /** Tin nhắn mới trong chat của một lượt quét nhãn; {@code payload.id} là lượt quét (số). */
    TAG_MESSAGE("tag_message", Group.CHAT, "Tin nhắn mới về nhãn QR",
            "Có tin nhắn mới về món đồ dán nhãn QR. Mở để trả lời."),
    /** Tin của mình bị đủ người báo cáo nên tự ẩn (I10); {@code payload.id} là tin. */
    ITEM_UNDER_REVIEW("item_under_review", Group.MODERATION, "Tin của bạn đang tạm ẩn",
            "Tin bị nhiều người báo cáo nên tạm ẩn để quản trị viên xem xét."),
    ITEM_RESTORED("item_restored", Group.MODERATION, "Tin của bạn đã hiện lại",
            "Quản trị viên đã xem xét và cho tin hiện lại."),
    ITEM_REMOVED("item_removed", Group.MODERATION, "Tin của bạn đã bị gỡ",
            "Quản trị viên gỡ tin vì vi phạm quy định, bạn bị trừ 10 điểm uy tín.");

    /** Nhóm bật/tắt, khớp các ô của {@link NotificationPrefs}; {@code MODERATION} không tắt được. */
    public enum Group {
        MATCH,
        CLAIM,
        CHAT,
        EXPIRY,
        MODERATION
    }

    private final String db;
    private final Group group;
    private final String title;
    private final String body;

    NotificationType(String db, Group group, String title, String body) {
        this.db = db;
        this.group = group;
        this.title = title;
        this.body = body;
    }

    public String db() {
        return db;
    }

    public String title() {
        return title;
    }

    public String body() {
        return body;
    }

    /** Màn app mở khi chạm thông báo ({@code payload.screen}). */
    public String screen() {
        if (this == TAG_SCANNED) {
            return "tag";
        }
        if (this == TAG_MESSAGE) {
            return "tag-chat";
        }
        return switch (group) {
            case CLAIM, CHAT -> "claim";
            case MATCH, EXPIRY, MODERATION -> "item";
        };
    }

    /** Có gửi push không; hộp thư thì luôn ghi (FR-NOTI-02). */
    public boolean pushEnabled(NotificationPrefs prefs) {
        return switch (group) {
            case MATCH -> prefs.match();
            case CLAIM -> prefs.claim();
            case CHAT -> prefs.chat();
            case EXPIRY -> prefs.expiry();
            case MODERATION -> true; // quyết định của quản trị viên về tin của mình: luôn báo
        };
    }

    public static NotificationType fromDb(String db) {
        for (NotificationType t : values()) {
            if (t.db.equals(db)) {
                return t;
            }
        }
        throw new IllegalArgumentException("Loại thông báo không hợp lệ: " + db);
    }
}
