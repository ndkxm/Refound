package com.refound.moderation.application;

import com.refound.moderation.infrastructure.ReputationRepository;
import java.time.Clock;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Điểm uy tín (BR-05, 05 C6, C8, I12): mỗi lần cộng/trừ ghi một dòng lịch sử và cập nhật tổng. Gọi trong transaction của
 * hành động gây ra nó.
 */
@Service
public class ReputationService {

    /** C6: bàn giao bằng QR. Tự xác nhận (C6b) không được cộng. */
    public static final int HANDOVER_QR = 10;

    /** C8 bên vi phạm, I12 tác giả tin bị gỡ. */
    public static final int PENALTY = -10;

    private final ReputationRepository reputation;
    private final Clock clock;

    public ReputationService(ReputationRepository reputation, Clock clock) {
        this.reputation = reputation;
        this.clock = clock;
    }

    public void handoverByQr(UUID finderId, UUID claimId) {
        reputation.add(finderId, HANDOVER_QR, "handover_qr", claimId, clock.instant());
    }

    /** C8: bên vi phạm trong tranh chấp. */
    public void disputeFault(UUID userId, UUID claimId) {
        reputation.add(userId, PENALTY, "dispute_fault", claimId, clock.instant());
    }

    /** I12: tác giả tin bị admin gỡ. */
    public void itemRemoved(UUID authorId) {
        reputation.add(authorId, PENALTY, "item_removed", null, clock.instant());
    }
}
