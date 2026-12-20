package com.refound.item.application;

import java.util.UUID;

/**
 * Tin quay về {@code open} sau một thời gian bị khóa (I4 claim bị trả, I11 admin khôi phục, I9 gia hạn). Lúc khóa, tin
 * đối ứng đăng mới không được chấm với tin này; phát trong transaction đổi trạng thái để đối chiếu chạy lại sau commit.
 */
public record ItemReopened(UUID itemId) {}
