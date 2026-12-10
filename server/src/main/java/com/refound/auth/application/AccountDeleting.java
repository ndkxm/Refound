package com.refound.auth.application;

import java.util.UUID;

/**
 * Tài khoản sắp bị xóa (FR-AUTH-04). Phát trong transaction xóa, trước khi xóa mềm tin; module claim nghe đồng bộ để
 * đóng các claim đang chờ, và ném lỗi nếu còn bàn giao dở thì cả lần xóa bị rollback.
 */
public record AccountDeleting(UUID userId) {}
