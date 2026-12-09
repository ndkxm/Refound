package com.refound.item.application;

import java.util.UUID;

/**
 * Tin giấy tờ vừa có, đổi hoặc bỏ nhận diện kín, hoặc đổi danh mục (13.4). Phát trong transaction ghi tin; đối chiếu
 * theo nhận diện nghe sau commit.
 */
public record IdentityChanged(UUID itemId) {}
