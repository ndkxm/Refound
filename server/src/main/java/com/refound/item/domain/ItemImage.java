package com.refound.item.domain;

import java.util.UUID;

/**
 * Một dòng {@code item_images}: bản lớn 1024px và bản nhỏ 512px trong bucket private (ADR-06, ADR-14); {@code dhash}
 * của bản nhỏ để nghi trùng (04 §4.5), null nếu không giải mã được.
 */
public record ItemImage(UUID id, UUID itemId, int position, String fullPath, String thumbPath, Long dhash) {}
