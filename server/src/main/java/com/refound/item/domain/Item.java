package com.refound.item.domain;

import com.refound.common.GeoPoint;
import java.time.Instant;
import java.util.UUID;

/**
 * Một dòng {@code items} kèm cờ {@code sensitive} của danh mục. Không có {@code ai_caption}: chỉ job embedding dùng.
 * {@code publicImages}, {@code idHint}, {@code hasIdentity}: tin giấy tờ (13-giay-to.md); {@code hasIdentity} đọc từ
 * {@code item_identifiers}, không có giá trị HMAC.
 */
public record Item(
        UUID id,
        UUID authorId,
        ItemType type,
        ItemStatus status,
        String category,
        boolean sensitive,
        String description,
        Instant happenedAt,
        GeoPoint location,
        GeoPoint publicLocation,
        Integer radiusM,
        String embeddingStatus,
        String closedReason,
        Instant createdAt,
        Instant updatedAt,
        Instant lastActivityAt,
        Instant deletedAt,
        boolean publicImages,
        String idHint,
        boolean hasIdentity) {

    public ItemAccess.Facts facts() {
        return new ItemAccess.Facts(authorId, type, status, deletedAt != null);
    }
}
