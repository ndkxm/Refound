package com.refound.matching.application;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.common.ApiException;
import com.refound.common.ApiException.FieldError;
import com.refound.common.Viewer;
import com.refound.item.domain.Item;
import com.refound.item.domain.ItemAccess;
import com.refound.item.domain.ItemStatus;
import com.refound.item.domain.ItemType;
import com.refound.item.application.ItemDtos.ItemSummaryDto;
import com.refound.item.application.ItemQueryService;
import com.refound.matching.domain.MatchReasons;
import com.refound.matching.domain.MatchScorer;
import com.refound.matching.domain.MatchScorer.Components;
import com.refound.matching.domain.MatchScorer.Input;
import com.refound.matching.domain.MatchScorer.Score;
import com.refound.matching.domain.MatchWeights;
import com.refound.matching.infrastructure.EmbeddingClient;
import com.refound.matching.infrastructure.MatchRepository;
import com.refound.matching.infrastructure.MatchRepository.Pair;
import com.refound.matching.infrastructure.MatchRepository.Row;
import com.refound.notification.application.NotificationService;
import com.refound.notification.domain.NotificationType;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Đối chiếu nền (04 §4.4, FR-MATCH-03): sau khi một tin có vector, chấm mọi tin đối ứng bằng {@link MatchScorer}, lưu
 * cặp có điểm ≥ ngưỡng lưu ({@link MatchWeights#DEFAULT}) vào {@code match_candidates}, báo cả chủ tin mất lẫn chủ tin nhặt khi
 * {@link MatchScorer#shouldNotify} (một lần mỗi cặp).
 */
@Service
public class MatchService {


    /** Thành phần điểm và giá trị thô, lưu ở {@code match_candidates.components} để dựng lại lý do khớp. */
    record Stored(double v, double d, double t, double c, double distanceM, Integer radiusM, double deltaHours,
            String identity) {}

    /** {@code Stored.identity}: cặp trùng giấy tờ (13.4); null với cặp thường. */
    static final String IDENTITY_FULL = "full";
    static final String IDENTITY_SUFFIX = "suffix";

    public record MatchDto(UUID matchId, ItemSummaryDto otherItem, double score, List<String> reasons, String source) {}

    private final MatchRepository repo;
    private final EmbeddingClient embeddings;
    private final MatchWeights weights;
    private final ItemQueryService items;
    private final NotificationService notifications;
    private final TransactionTemplate tx;
    private final ObjectMapper json;
    private final Clock clock;

    public MatchService(MatchRepository repo, EmbeddingClient embeddings, MatchWeights weights, ItemQueryService items,
            NotificationService notifications, TransactionTemplate tx, ObjectMapper json, Clock clock) {
        this.repo = repo;
        this.embeddings = embeddings;
        this.weights = weights;
        this.items = items;
        this.notifications = notifications;
        this.tx = tx;
        this.json = json;
        this.clock = clock;
    }

    /** Chấm lại mọi cặp của tin vừa embed xong; cặp {@code auto} không còn qua ngưỡng thì bỏ. */
    public void matchItem(UUID itemId) {
        List<Pair> pairs = repo.pairsOf(itemId, embeddings.model());
        tx.executeWithoutResult(s -> {
            List<UUID> kept = new ArrayList<>();
            for (Pair p : pairs) {
                Input in = input(p);
                Score score = MatchScorer.score(in, weights);
                if (score.total() < weights.storeThreshold()) {
                    continue;
                }
                kept.add(p.lostId().equals(itemId) ? p.foundId() : p.lostId());
                repo.upsert(p.lostId(), p.foundId(), round(score.total()), write(score.components(), in, null));
                // Ai đăng trước cũng vậy: cặp chỉ được chấm khi tin sau có vector, lúc đó báo cả hai chủ tin.
                if (MatchScorer.shouldNotify(score, weights)
                        && repo.markNotified(p.lostId(), p.foundId(), clock.instant())) {
                    notifications.notify(p.lostAuthorId(), NotificationType.MATCH_FOUND, p.lostId());
                    notifications.notify(p.foundAuthorId(), NotificationType.MATCH_FOUND_FINDER, p.foundId());
                }
            }
            repo.deleteStaleAuto(itemId, kept);
        });
    }

    /**
     * Đối chiếu theo nhận diện kín (13.4, FR-MATCH-07): mọi tin đối ứng trùng 4 ký tự cuối trên giấy tờ, bất kể khoảng
     * cách, thời gian và vector. Trùng cả họ tên thì điểm 1 và báo ngay cả hai tác giả (một lần mỗi cặp); chỉ trùng số thì
     * lưu với điểm thường, không báo. Ứng viên {@code identity} cũ không còn trùng thì bỏ. Gọi trong transaction.
     */
    public void matchIdentity(UUID itemId) {
        List<UUID> kept = new ArrayList<>();
        for (MatchRepository.IdentityPair ip : repo.identityPairsOf(itemId)) {
            Pair p = repo.pair(ip.lostId(), ip.foundId(), embeddings.model()).orElseThrow();
            Input in = input(p);
            Score score = MatchScorer.score(in, weights);
            kept.add(p.lostId().equals(itemId) ? p.foundId() : p.lostId());
            repo.upsertIdentity(p.lostId(), p.foundId(), ip.sameName() ? 1 : round(score.total()),
                    write(score.components(), in, ip.sameName() ? IDENTITY_FULL : IDENTITY_SUFFIX));
            if (ip.sameName() && repo.markNotified(p.lostId(), p.foundId(), clock.instant())) {
                notifications.notify(p.lostAuthorId(), NotificationType.MATCH_FOUND, p.lostId());
                notifications.notify(p.foundAuthorId(), NotificationType.MATCH_FOUND_FINDER, p.foundId());
            }
        }
        repo.deleteStaleIdentity(itemId, kept);
    }

    /**
     * FR-MATCH-06: Finder gắn tin {@code found} của mình vào tin {@code lost} của người khác. Ghi cặp bất kể điểm
     * (không cần AI: chưa có vector thì điểm ảnh bằng 0), báo chủ tin mất lần đầu. Chủ vẫn phải gửi claim (BR-14).
     */
    public UUID report(Viewer me, UUID lostId, UUID foundId) {
        Item lost = items.find(lostId).filter(i -> i.type() == ItemType.LOST)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tin."));
        ItemAccess.requireView(lost.facts(), me);
        if (repo.blockedEitherWay(me.id(), lost.authorId())) {
            throw ApiException.notFound("Không tìm thấy tin."); // 03 §3.5
        }
        Item found = items.find(foundId).filter(i -> i.deletedAt() == null)
                .orElseThrow(() -> ApiException.validation(
                        List.of(new FieldError("foundItemId", "Không tìm thấy tin nhặt được này"))));
        if (!me.is(found.authorId())) {
            throw ApiException.forbidden("Chỉ gắn được tin nhặt được của chính bạn."); // X8
        }
        if (me.is(lost.authorId())) {
            throw ApiException.forbidden("Đây là tin của chính bạn.");
        }
        if (found.type() != ItemType.FOUND || found.status() != ItemStatus.OPEN || lost.status() != ItemStatus.OPEN) {
            throw ApiException.invalidState("Một trong hai tin không còn mở.");
        }
        Pair p = repo.pair(lostId, foundId, embeddings.model()).orElseThrow();
        Input in = input(p);
        Score score = MatchScorer.score(in, weights);
        return tx.execute(s -> {
            MatchRepository.Reported r = repo.upsertReport(lostId, foundId, round(score.total()),
                    write(score.components(), in, null), clock.instant());
            if (!"finder_report".equals(r.previousSource())) {
                notifications.notify(lost.authorId(), NotificationType.FOUND_REPORTED, lostId);
            }
            return r.matchId();
        });
    }

    /** {@code GET /items/{id}/matches}: chỉ tác giả tin (X7: người khác → 404 như không tồn tại). */
    public List<MatchDto> list(Viewer me, UUID itemId) {
        items.find(itemId)
                .filter(i -> i.deletedAt() == null && me.is(i.authorId()))
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tin."));
        List<Row> rows = repo.listFor(itemId);
        Map<UUID, ItemSummaryDto> others = items.summaries(rows.stream().map(Row::otherItemId).toList());
        List<MatchDto> out = new ArrayList<>();
        for (Row r : rows) {
            ItemSummaryDto other = others.get(r.otherItemId());
            if (other != null) {
                Stored s = read(r.components());
                Input raw = new Input(null, s.distanceM(), s.radiusM(), s.deltaHours(), null, null);
                List<String> reasons = new ArrayList<>();
                if (IDENTITY_FULL.equals(s.identity())) {
                    reasons.add("Trùng họ tên và 4 số cuối trên thẻ");
                } else if (IDENTITY_SUFFIX.equals(s.identity())) {
                    reasons.add("Trùng 4 số cuối trên thẻ");
                }
                reasons.addAll(MatchReasons.of(new Components(s.v(), s.d(), s.t(), s.c()), raw, true));
                out.add(new MatchDto(r.matchId(), other, r.score(), reasons, r.source()));
            }
        }
        return out;
    }

    /** {@code POST /matches/{id}/dismiss}: tác giả một trong hai tin; ẩn với cả hai bên. */
    public void dismiss(Viewer me, UUID matchId) {
        repo.authors(matchId)
                .filter(a -> me.is(a.lostAuthorId()) || me.is(a.foundAuthorId()))
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy ứng viên khớp."));
        repo.dismiss(matchId);
    }

    private static Input input(Pair p) {
        return new Input(p.cosine(), p.distanceM(), p.radiusM(), p.deltaHours(),
                new MatchScorer.Category(p.lostCategory(), p.lostGroup()),
                new MatchScorer.Category(p.foundCategory(), p.foundGroup()));
    }

    private String write(Components c, Input in, String identity) {
        try {
            return json.writeValueAsString(new Stored(round(c.v()), round(c.d()), round(c.t()), round(c.c()),
                    Math.round(in.distanceM()), in.radiusM(), round(in.deltaHours()), identity));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    private Stored read(String components) {
        try {
            return json.readValue(components, Stored.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    private static double round(double x) {
        return Math.round(x * 1000) / 1000.0;
    }
}
