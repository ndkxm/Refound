package com.refound.claim.application;

import com.refound.auth.application.UserPublicDto;
import com.refound.common.GeoPoint;
import com.refound.item.application.ItemDtos.ImageDto;
import com.refound.item.application.ItemDtos.ItemSummaryDto;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/** DTO của claim (06 §6.2). */
public final class ClaimDtos {

    private ClaimDtos() {}

    /**
     * Chi tiết claim cho hai bên và admin.
     *
     * @param role {@code claimant}, {@code finder}, hoặc null với admin
     * @param question câu hỏi kín người gửi đã trả lời; null với admin (03 §3.2: admin xem siêu dữ liệu và lý do)
     * @param answer câu trả lời của người gửi, hiện cho cả hai bên; null với admin
     * @param otherParty bên kia (với admin: người gửi)
     * @param exactLocation vị trí chính xác của tin, chỉ khi claim {@code accepted} hoặc {@code completed}
     * @param images mọi ảnh của tin kể cả nhạy cảm, chỉ khi claim {@code accepted} hoặc {@code completed}
     */
    public record ClaimDto(
            UUID id,
            String status,
            String role,
            ItemSummaryDto item,
            UUID lostItemId,
            String question,
            String answer,
            String rejectReason,
            String cancelReason,
            UserPublicDto otherParty,
            GeoPoint exactLocation,
            List<ImageDto> images,
            OffsetDateTime createdAt,
            OffsetDateTime updatedAt) {}

    /** Một dòng của {@code GET /claims}. */
    public record ClaimSummaryDto(
            UUID id, String status, String role, ItemSummaryDto item, OffsetDateTime createdAt,
            OffsetDateTime updatedAt) {}

    public record QuestionDto(String question) {}

    /** C5b: app vẽ QR từ chuỗi {@code refound:handover:{claimId}:{code}} (06). */
    public record HandoverCodeDto(String code, OffsetDateTime expiresAt) {}
}
