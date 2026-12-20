package com.refound.item.application;

import com.refound.common.ApiException;
import com.refound.common.ApiException.FieldError;
import com.refound.common.GeoPoint;
import com.refound.common.Jpeg;
import com.refound.common.Viewer;
import com.refound.common.storage.StorageClient;
import com.refound.item.application.ItemDtos.ItemOwnerDto;
import com.refound.item.domain.Category;
import com.refound.item.domain.CoverMark;
import com.refound.item.domain.CoverPainter;
import com.refound.item.domain.DuplicateRule;
import com.refound.item.domain.IdHint;
import com.refound.item.domain.IdentityNormalizer;
import com.refound.item.domain.Item;
import com.refound.item.domain.ItemAccess;
import com.refound.item.domain.ItemAction;
import com.refound.item.domain.ImageHash;
import com.refound.item.domain.ItemImage;
import com.refound.item.domain.ItemRules;
import com.refound.item.domain.ItemRules.Draft;
import com.refound.item.domain.ItemRules.Identity;
import com.refound.item.domain.ItemStateMachine;
import com.refound.item.domain.ItemStatus;
import com.refound.item.domain.ItemType;
import com.refound.item.domain.LocationRounding;
import com.refound.item.domain.PostingLimit;
import com.refound.item.infrastructure.CategoryRepository;
import com.refound.item.infrastructure.ItemRepository;
import com.refound.item.infrastructure.ItemRepository.Secret;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.RestClientException;

/** Ghi tin: tạo (I1), sửa (I2), đóng (I7), báo đã tìm thấy (I6), gia hạn (I9), xóa (I13). FR-ITEM-01, 02, 05. */
@Service
public class ItemService {

    static final int MAX_IMAGE_BYTES = 1024 * 1024; // ADR-06
    private static final Logger log = LoggerFactory.getLogger(ItemService.class);

    private final ItemRepository items;
    private final CategoryRepository categories;
    private final StorageClient storage;
    private final ItemViews views;
    private final TransactionTemplate tx;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final IdentityHasher hasher;

    public ItemService(ItemRepository items, CategoryRepository categories, StorageClient storage, ItemViews views,
            TransactionTemplate tx, ApplicationEventPublisher events, Clock clock, IdentityHasher hasher) {
        this.items = items;
        this.categories = categories;
        this.storage = storage;
        this.views = views;
        this.tx = tx;
        this.events = events;
        this.clock = clock;
        this.hasher = hasher;
    }

    /** Ảnh của một vị trí: bản lớn 1024px và bản nhỏ 512px, đều JPEG do app resize (ADR-06). */
    public record ImageUpload(byte[] full, byte[] thumb) {}

    /**
     * Phần D15 của tin giấy tờ (13-giay-to.md): {@code covers} là nét che, phần tử thứ i ứng với ảnh i, chỉ có khi
     * {@code publicImages}; {@code identity} null là không gửi.
     */
    public record Sensitive(boolean publicImages, List<List<CoverMark>> covers, Identity identity) {

        public static final Sensitive NONE = new Sensitive(false, List.of(), null);
    }

    /**
     * Kiểm dữ liệu → kiểm BR-09 → nghi trùng (bỏ qua khi {@code force}, FR-MATCH-04) → upload ảnh → một transaction ghi tin, ảnh, câu hỏi kín. Ảnh lên Storage trước
     * transaction: Storage lỗi thì 503 và DB không có gì (7.3).
     */
    public ItemOwnerDto create(Viewer me, Draft draft, List<ImageUpload> images, Sensitive extra, boolean force) {
        Instant now = clock.instant();
        Category category = categories.find(draft.category()).orElse(null);
        boolean sensitive = category != null && category.sensitive();
        List<FieldError> errors = new ArrayList<>(ItemRules.validate(
                draft, category != null, sensitive, images.size(), now));
        errors.addAll(ItemRules.validateSensitive(draft.type(), sensitive, extra.publicImages(), images.size(),
                extra.covers(), extra.identity()));
        errors.addAll(imageErrors(images, "full", "thumb"));
        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }
        requireUnderLimit(items.createdSince(me.id(), now.minus(PostingLimit.WINDOW)), now); // chặn sớm, trước upload
        boolean sendsIdentity = sensitive && extra.identity() != null && !extra.identity().isEmpty();
        if (sendsIdentity) {
            requireIdentityUnderLimit(me, now);
        }
        List<Long> hashes = images.stream().map(im -> ImageHash.dhash(im.thumb())).toList(); // có thể có null
        if (!force) {
            requireNotDuplicate(me, draft, hashes.stream().filter(Objects::nonNull).toList());
        }

        List<ImageUpload> covers = paintCovers(images, extra.covers());
        UUID id = UUID.randomUUID();
        List<ItemImage> stored = upload(id, images, covers, hashes);
        Identity identity = sendsIdentity ? extra.identity() : null;
        Item item = new Item(id, me.id(), draft.type(), ItemStatus.OPEN, category.code(), category.sensitive(),
                draft.description(), draft.happenedAt(), draft.location(),
                LocationRounding.publicLocation(draft.type(), draft.location()), draft.radiusM(), "pending", null,
                now, now, now, null, extra.publicImages(), identity == null ? null : IdHint.of(identity.fullName()),
                identity != null);

        tx.executeWithoutResult(status -> {
            items.lockAuthor(me.id());
            // đếm lại trong khóa: request song song khác có thể vừa ghi xong. Ảnh đã upload thì thành rác.
            // shortcut: không xóa ảnh rác khi thua ở đây (rất hiếm), thêm StorageClient.delete nếu Storage đầy
            requireUnderLimit(items.createdSince(me.id(), now.minus(PostingLimit.WINDOW)), now);
            items.insert(item);
            stored.forEach(items::insertImage);
            if (draft.type() == ItemType.FOUND) {
                items.upsertSecret(id, draft.question(), draft.answer());
            }
            if (identity != null) {
                requireIdentityUnderLimit(me, now); // đếm lại trong khóa như BR-09
                items.recordIdentitySubmission(me.id(), now);
                saveIdentity(id, identity);
                events.publishEvent(new IdentityChanged(id)); // đối chiếu theo nhận diện sau commit (13.4)
            }
            events.publishEvent(new ItemContentChanged(id)); // job embedding chạy sau commit (I1)
        });
        return views.owner(item, stored);
    }

    /**
     * Phần {@code PATCH /items/{id}}: trường null là giữ nguyên; chuỗi đã bỏ khoảng trắng (rỗng thì bị báo lỗi độ dài).
     * {@code publicImages} chỉ tắt được (bản che chỉ gửi lúc tạo); {@code identity} thay toàn bộ, cả hai trống là xóa.
     */
    public record Edit(
            String description,
            String category,
            Instant happenedAt,
            GeoPoint location,
            Integer radiusM,
            String question,
            String answer,
            Boolean publicImages,
            Identity identity) {}

    /**
     * I2: tác giả sửa tin {@code open}. Kiểm lại toàn bộ tin sau khi gộp (đổi sang danh mục nhạy cảm mà tin mất có
     * ảnh → 400). Đổi mô tả hoặc danh mục thì vector cũ bị xóa và tin vào lại hàng đợi embedding; danh mục mới nhạy
     * cảm thì bỏ mô tả ảnh của AI (BR-08). Đổi vị trí tính lại vị trí công khai.
     */
    public ItemOwnerDto edit(Viewer me, UUID id, Edit edit) {
        Instant now = clock.instant();
        Item item = load(id);
        ItemAccess.requireAuthor(item.facts(), me);
        ItemStateMachine.next(item.status(), ItemAction.EDIT, item.type());

        String categoryCode = edit.category() != null ? edit.category() : item.category();
        Category category = categories.find(categoryCode).orElse(null);
        Secret secret = item.type() == ItemType.FOUND ? items.findSecret(id).orElse(null) : null;
        GeoPoint location = edit.location() != null ? edit.location() : item.location();
        Draft merged = new Draft(item.type(), categoryCode, or(edit.description(), item.description()),
                or(edit.happenedAt(), item.happenedAt()), location, or(edit.radiusM(), item.radiusM()),
                // tin mất: câu hỏi rỗng app gửi kèm coi như không gửi; có nội dung thì bị từ chối (BR-13)
                item.type() == ItemType.FOUND
                        ? or(edit.question(), secret == null ? null : secret.question()) : ItemRules.clean(edit.question()),
                item.type() == ItemType.FOUND
                        ? or(edit.answer(), secret == null ? null : secret.answer()) : ItemRules.clean(edit.answer()));
        int imageCount = items.findImages(List.of(id)).size();
        boolean sensitive = category != null && category.sensitive();
        // 13.2: bản che chỉ có lúc tạo nên không bật lại được; đổi khỏi danh mục giấy tờ thì tắt luôn
        boolean publicImages = sensitive && item.publicImages() && !Boolean.FALSE.equals(edit.publicImages());
        // thời điểm cũ không đổi thì vốn đã qua kiểm "không ở tương lai" lúc tạo
        List<FieldError> errors = new ArrayList<>(ItemRules.validate(merged, category != null, sensitive, imageCount,
                now));
        if (Boolean.TRUE.equals(edit.publicImages()) && !item.publicImages()) {
            errors.add(new FieldError("publicImages", "Chỉ chọn hiện ảnh được lúc đăng tin"));
        }
        errors.addAll(ItemRules.validateSensitive(item.type(), sensitive, publicImages, imageCount,
                null, edit.identity()));
        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }

        // 13.5: đổi sang danh mục không nhạy cảm thì bỏ nhận diện; gửi identity thì thay toàn bộ (trống là xóa)
        Identity identity = !sensitive ? new Identity(null, null) : edit.identity();
        String idHint = identity == null ? item.idHint() : IdHint.of(identity.fullName());
        boolean hasIdentity = identity == null ? item.hasIdentity() : !identity.isEmpty();
        Item next = new Item(id, item.authorId(), item.type(), item.status(), category.code(), category.sensitive(),
                merged.description(), merged.happenedAt(), location,
                LocationRounding.publicLocation(item.type(), location), merged.radiusM(), item.embeddingStatus(),
                item.closedReason(), item.createdAt(), now, now, null, publicImages, idHint, hasIdentity);
        boolean reembed = !next.description().equals(item.description()) || !next.category().equals(item.category());
        boolean sendsIdentity = identity != null && !identity.isEmpty();
        tx.executeWithoutResult(status -> {
            if (sendsIdentity) {
                items.lockAuthor(me.id());
                requireIdentityUnderLimit(me, now);
                items.recordIdentitySubmission(me.id(), now);
            }
            if (!items.update(next, reembed, category.sensitive(), now)) {
                throw changedMeanwhile();
            }
            if (reembed) {
                items.deleteEmbeddings(id); // I2: vector cũ không còn đúng với nội dung mới
                events.publishEvent(new ItemContentChanged(id));
            }
            if (item.type() == ItemType.FOUND
                    && (secret == null || !merged.question().equals(secret.question()) || !merged.answer().equals(secret.answer()))) {
                items.upsertSecret(id, merged.question(), merged.answer());
            }
            boolean identitySaved = identity != null && (item.hasIdentity() || !identity.isEmpty());
            if (identitySaved) {
                saveIdentity(id, identity);
            }
            if (identitySaved || (hasIdentity && !next.category().equals(item.category()))) {
                events.publishEvent(new IdentityChanged(id)); // 13.4: chạy lại để thêm hoặc bỏ ứng viên
            }
        });
        return ownerView(id);
    }

    /** Chỉ HMAC vào DB (BR-16); chữ gốc dừng ở đây, không ghi log. */
    private void saveIdentity(UUID id, Identity identity) {
        items.replaceIdentifiers(id, hasher.hash(IdentityNormalizer.name(identity.fullName())),
                hasher.hash(IdentityNormalizer.suffix(identity.suffix())));
    }

    /** I7: đóng tin kèm lý do ngắn; claim {@code submitted} → {@code rejected} qua {@link ItemWithdrawn} (C4b). */
    public ItemOwnerDto close(Viewer me, UUID id, String reason) {
        int n = reason == null ? 0 : reason.codePointCount(0, reason.length());
        if (n < 1 || n > 200) {
            throw ApiException.validation(List.of(new FieldError("reason", "Lý do dài 1–200 ký tự")));
        }
        return transition(me, id, ItemAction.CLOSE, reason, false);
    }

    /** I6: chủ tin {@code lost} tự báo đã tìm thấy. Đóng {@code match_candidates} thêm ở P1-02. */
    public ItemOwnerDto markFound(Viewer me, UUID id) {
        return transition(me, id, ItemAction.MARK_FOUND, null, false);
    }

    /** I9: gia hạn tin hết hạn; là hoạt động nên đặt lại mốc 30 ngày (BR-07). */
    public ItemOwnerDto renew(Viewer me, UUID id) {
        return transition(me, id, ItemAction.RENEW, null, true);
    }

    /** I13: xóa mềm, claim {@code submitted} bị từ chối (C4b). Tin đang bàn giao ({@code claimed}) hoặc chờ admin → 409. */
    public void delete(Viewer me, UUID id) {
        Item item = load(id);
        ItemAccess.requireAuthor(item.facts(), me);
        ItemStateMachine.next(item.status(), ItemAction.DELETE, item.type());
        tx.executeWithoutResult(s -> {
            if (!items.softDelete(id, item.status(), clock.instant())) {
                throw changedMeanwhile();
            }
            events.publishEvent(new ItemWithdrawn(id, ItemWithdrawn.Reason.DELETED));
        });
    }

    /**
     * I3, I4, I5: tin đổi trạng thái theo claim (C2 chấp nhận → {@code claimed}; C5, C7 → về {@code open}; C6, C6b →
     * {@code returned}). Gọi từ {@code ClaimService} trong transaction của nó, nên tin đổi thất bại thì claim cũng
     * không đổi.
     */
    public void applyClaimEvent(UUID id, ItemAction action) {
        if (action != ItemAction.CLAIM_ACCEPTED && action != ItemAction.CLAIM_RELEASED
                && action != ItemAction.HANDOVER_DONE) {
            throw new IllegalArgumentException("Không phải sự kiện claim: " + action);
        }
        Item item = load(id);
        ItemStatus to = ItemStateMachine.next(item.status(), action, item.type());
        // tin về open sau thời gian dài claimed: đặt lại mốc 30 ngày, nếu không job hết hạn ẩn ngay mà không báo trước
        boolean reopened = action == ItemAction.CLAIM_RELEASED;
        if (!items.changeStatus(id, item.status(), to, null, reopened, clock.instant())) {
            throw changedMeanwhile();
        }
        if (reopened) {
            events.publishEvent(new ItemReopened(id));
        }
    }

    /**
     * I10–I12: đủ báo cáo → {@code under_review}; admin khôi phục → {@code open}; admin gỡ → {@code closed} và các claim
     * chờ bị từ chối (C4b). Gọi từ module moderation trong transaction của nó (đã kiểm quyền admin).
     *
     * @return false nếu tin vừa đổi trạng thái giữa lúc đọc và lúc ghi
     * @throws com.refound.common.InvalidTransitionException tin không ở trạng thái cho phép (409)
     */
    public boolean applyModeration(UUID id, ItemAction action) {
        if (action != ItemAction.REPORT_THRESHOLD && action != ItemAction.RESTORE && action != ItemAction.REMOVE) {
            throw new IllegalArgumentException("Không phải hành động kiểm duyệt: " + action);
        }
        Item item = load(id);
        ItemStatus to = ItemStateMachine.next(item.status(), action, item.type());
        String reason = action == ItemAction.REMOVE ? "Quản trị viên gỡ tin vi phạm" : null;
        boolean reopened = action == ItemAction.RESTORE; // như I4: chờ admin lâu thì không hết hạn ngay khi khôi phục
        if (!items.changeStatus(id, item.status(), to, reason, reopened, clock.instant())) {
            return false;
        }
        if (action == ItemAction.REMOVE) {
            events.publishEvent(new ItemWithdrawn(id, ItemWithdrawn.Reason.REMOVED));
        }
        if (reopened) {
            events.publishEvent(new ItemReopened(id));
        }
        return true;
    }

    /** Có claim mới là "hoạt động" của tin: đặt lại mốc 30 ngày (05 §5.1). */
    public void touchActivity(UUID id) {
        items.touchActivity(id, clock.instant());
    }

    private ItemOwnerDto transition(Viewer me, UUID id, ItemAction action, String closedReason, boolean touchActivity) {
        Item item = load(id);
        ItemAccess.requireAuthor(item.facts(), me);
        ItemStatus to = ItemStateMachine.next(item.status(), action, item.type());
        tx.executeWithoutResult(s -> {
            if (!items.changeStatus(id, item.status(), to, closedReason, touchActivity, clock.instant())) {
                throw changedMeanwhile();
            }
            if (action == ItemAction.CLOSE) {
                events.publishEvent(new ItemWithdrawn(id, ItemWithdrawn.Reason.CLOSED));
            }
            if (action == ItemAction.RENEW) {
                events.publishEvent(new ItemReopened(id));
            }
        });
        return ownerView(id);
    }

    /** 409 kèm id tin cũ để app hỏi "Vẫn đăng?" rồi gửi lại với {@code force=true} (04 §4.5). */
    private void requireNotDuplicate(Viewer me, Draft draft, List<Long> hashes) {
        List<DuplicateRule.Existing> existing = items.ofAuthor(me.id(), draft.location());
        DuplicateRule.find(draft.type(), draft.category(), draft.happenedAt(), hashes, existing).ifPresent(id -> {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_SUSPECTED",
                    "Bạn đã đăng một tin tương tự gần đây.", Map.of("existingItemId", id));
        });
    }

    private Item load(UUID id) {
        return items.findById(id).orElseThrow(ItemQueryService::notFound);
    }

    private ItemOwnerDto ownerView(UUID id) {
        return views.owner(load(id), items.findImages(List.of(id)));
    }

    /** Trạng thái đổi giữa lúc đọc và lúc ghi ({@code UPDATE ... WHERE status} cập nhật 0 dòng, 05). */
    private static ApiException changedMeanwhile() {
        return ApiException.invalidState("Tin vừa được thay đổi, vui lòng tải lại.");
    }

    private static <T> T or(T value, T fallback) {
        return value != null ? value : fallback;
    }

    private static void requireUnderLimit(List<Instant> createdInWindow, Instant now) {
        PostingLimit.retryAfter(createdInWindow, now).ifPresent(wait -> {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED",
                    "Bạn đã đăng " + PostingLimit.MAX_PER_WINDOW + " tin trong 24 giờ qua, vui lòng thử lại sau.",
                    Map.of("retryAfterSeconds", ceilSeconds(wait)));
        });
    }

    /**
     * 13.4: gửi nhận diện kín tối đa 10 lần / 24 giờ (cùng con số với BR-09 nên dùng lại {@link PostingLimit}).
     * Không giới hạn thì sửa tin mất liên tục rồi đọc lý do khớp là dò ra số trên giấy tờ người khác.
     */
    private void requireIdentityUnderLimit(Viewer me, Instant now) {
        PostingLimit.retryAfter(items.identitySubmittedSince(me.id(), now.minus(PostingLimit.WINDOW)), now)
                .ifPresent(wait -> {
                    throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED",
                            "Bạn đã nhập thông tin giấy tờ " + PostingLimit.MAX_PER_WINDOW
                                    + " lần trong 24 giờ qua, vui lòng thử lại sau.",
                            Map.of("retryAfterSeconds", ceilSeconds(wait)));
                });
    }

    private static long ceilSeconds(Duration d) {
        return d.toSeconds() + (d.toNanosPart() > 0 ? 1 : 0);
    }

    /**
     * JPEG thật (byte đầu), ≤ 1 MB. Tomcat đã chặn > 1 MB trước ({@code max-file-size}); đây là lớp thứ hai và trả
     * cùng mã 413 {@code PAYLOAD_TOO_LARGE} như lớp đầu.
     */
    static List<FieldError> imageErrors(List<ImageUpload> images, String fullField, String thumbField) {
        List<FieldError> errors = new ArrayList<>();
        for (int i = 0; i < images.size(); i++) {
            check(errors, fullField + "[" + i + "]", images.get(i).full());
            check(errors, thumbField + "[" + i + "]", images.get(i).thumb());
        }
        return errors;
    }

    private static void check(List<FieldError> errors, String field, byte[] b) {
        if (b != null && b.length > MAX_IMAGE_BYTES) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "PAYLOAD_TOO_LARGE", "Ảnh quá lớn (tối đa 1 MB).");
        }
        if (!Jpeg.isJpeg(b)) {
            errors.add(new FieldError(field, "Ảnh phải là JPEG"));
        } else if (Jpeg.tooLarge(b)) {
            errors.add(new FieldError(field, "Ảnh tối đa " + Jpeg.MAX_SIDE + " px mỗi cạnh"));
        }
    }

    /** Bản che lớn/nhỏ vẽ từ chính ảnh i; {@code marks} rỗng hoặc đủ một phần tử cho mỗi ảnh (đã kiểm ở rules). */
    private static List<ImageUpload> paintCovers(List<ImageUpload> images, List<List<CoverMark>> marks) {
        List<ImageUpload> covers = new ArrayList<>();
        for (int i = 0; i < marks.size(); i++) {
            byte[] full = CoverPainter.paint(images.get(i).full(), marks.get(i), 0.8f);
            byte[] thumb = CoverPainter.paint(images.get(i).thumb(), marks.get(i), 0.7f);
            if (full == null || thumb == null) {
                throw ApiException.validation(List.of(new FieldError("full[" + i + "]", "Không đọc được ảnh để vẽ che")));
            }
            covers.add(new ImageUpload(full, thumb));
        }
        return covers;
    }

    /** {@code covers} rỗng hoặc cùng số phần tử với {@code images} (đã kiểm ở {@link ItemRules#validateSensitive}). */
    private List<ItemImage> upload(UUID itemId, List<ImageUpload> images, List<ImageUpload> covers, List<Long> hashes) {
        List<ItemImage> stored = new ArrayList<>();
        try {
            for (int pos = 0; pos < images.size(); pos++) {
                String full = "items/" + itemId + "/" + pos + ".jpg";
                String thumb = "items/" + itemId + "/" + pos + "_thumb.jpg";
                storage.upload(full, images.get(pos).full(), "image/jpeg");
                storage.upload(thumb, images.get(pos).thumb(), "image/jpeg");
                String coverFull = null;
                String coverThumb = null;
                if (!covers.isEmpty()) {
                    coverFull = "items/" + itemId + "/" + pos + "_cover.jpg";
                    coverThumb = "items/" + itemId + "/" + pos + "_cover_thumb.jpg";
                    storage.upload(coverFull, covers.get(pos).full(), "image/jpeg");
                    storage.upload(coverThumb, covers.get(pos).thumb(), "image/jpeg");
                }
                stored.add(new ItemImage(UUID.randomUUID(), itemId, pos, full, thumb, hashes.get(pos), coverFull,
                        coverThumb));
            }
        } catch (RestClientException e) {
            log.warn("Upload ảnh tin {} thất bại", itemId, e);
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "STORAGE_UNAVAILABLE",
                    "Không tải được ảnh lên, vui lòng thử lại.");
        }
        return stored;
    }
}
