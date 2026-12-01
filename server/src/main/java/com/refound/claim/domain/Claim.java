package com.refound.claim.domain;

import java.time.Instant;
import java.util.UUID;

/** Một dòng {@code claims} (02 §2.2). {@code finderId} chép từ tác giả tin {@code found} lúc tạo. */
public record Claim(
        UUID id,
        UUID foundItemId,
        UUID lostItemId,
        UUID claimantId,
        UUID finderId,
        ClaimStatus status,
        String answer,
        String rejectReason,
        String cancelReason,
        Instant createdAt,
        Instant updatedAt) {

    public ClaimAccess.Parties parties() {
        return new ClaimAccess.Parties(claimantId, finderId);
    }
}
