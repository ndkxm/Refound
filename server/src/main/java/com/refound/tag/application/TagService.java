package com.refound.tag.application;

import static com.refound.common.Times.vn;

import com.refound.chat.infrastructure.ChatRepository;
import com.refound.common.ApiException;
import com.refound.common.ApiException.FieldError;
import com.refound.common.GeoPoint;
import com.refound.common.Viewer;
import com.refound.common.storage.StorageClient;
import com.refound.notification.application.NotificationService;
import com.refound.notification.domain.NotificationType;
import com.refound.tag.domain.TagCode;
import com.refound.tag.domain.TagRules;
import com.refound.tag.infrastructure.TagRepository;
import com.refound.tag.infrastructure.TagRepository.Scan;
import com.refound.tag.infrastructure.TagRepository.Tag;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Nhãn QR dán lên đồ (FR-TAG-01). Chủ tạo nhãn, in QR {@code refound://tag/<code>}; người nhặt quét rồi gửi lời nhắn
 * (kèm vị trí nếu muốn), chủ nhận thông báo. Hai bên không thấy danh tính của nhau: người quét không thấy tên nhãn
 * hay chủ, chủ không thấy ai quét. Nhãn của người khác trả 404 như không tồn tại (kể cả admin).
 */
@Service
public class TagService {

    /** Số lượt quét gần nhất trả kèm chi tiết nhãn. */
    static final int SCANS_SHOWN = 20;

    public record TagDto(UUID id, String label, String code, OffsetDateTime createdAt, int scanCount,
            OffsetDateTime lastScanAt) {}

    public record ScanDto(long id, String message, GeoPoint location, OffsetDateTime createdAt) {}

    /** Kết quả quét: lượt quét cũng là id cuộc trò chuyện với chủ nhãn. */
    public record ScanResult(long scanId) {}

    public record TagDetailDto(UUID id, String label, String code, OffsetDateTime createdAt, List<ScanDto> scans) {}

    private final TagRepository tags;
    private final ChatRepository messages;
    private final NotificationService notifications;
    private final StorageClient storage;
    private final TransactionTemplate tx;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public TagService(TagRepository tags, ChatRepository messages, NotificationService notifications,
            StorageClient storage, TransactionTemplate tx, Clock clock) {
        this.tags = tags;
        this.messages = messages;
        this.notifications = notifications;
        this.storage = storage;
        this.tx = tx;
        this.clock = clock;
    }

    public TagDto create(Viewer me, String label) {
        List<FieldError> errors = TagRules.validateLabel(label);
        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }
        // shortcut: đếm rồi ghi không khóa, hai request song song có thể vượt MAX_TAGS một nhãn; chặn spam là đủ.
        if (tags.countByOwner(me.id()) >= TagRules.MAX_TAGS) {
            throw ApiException.invalidState("Mỗi người tạo tối đa " + TagRules.MAX_TAGS + " nhãn. Xóa bớt nhãn cũ.");
        }
        UUID id = tags.insert(me.id(), label, TagCode.issue(random), clock.instant());
        return toDto(tags.find(id).orElseThrow());
    }

    public List<TagDto> mine(Viewer me) {
        return tags.listByOwner(me.id()).stream().map(TagService::toDto).toList();
    }

    public TagDetailDto detail(Viewer me, UUID id) {
        Tag t = owned(me, id);
        List<ScanDto> scans = tags.scans(id, SCANS_SHOWN).stream().map(TagService::toDto).toList();
        return new TagDetailDto(t.id(), t.label(), t.code(), vn(t.createdAt()), scans);
    }

    /** Ảnh trong chat của các lượt quét xóa khỏi Storage sau khi xóa dòng. */
    public void delete(Viewer me, UUID id) {
        storage.delete(tags.delete(id, me.id()).orElseThrow(TagService::notFound));
    }

    /**
     * Người nhặt quét nhãn. Mã lạ hoặc nhãn đã xóa → 404; nhãn của chính mình → 409; quét lại cùng nhãn trong
     * {@link TagRules#RESCAN_WINDOW} → 429. Ghi lượt quét, lời nhắn làm tin đầu của chat và thông báo cho chủ trong
     * một transaction.
     */
    public ScanResult scan(Viewer me, String code, String message, GeoPoint location) {
        List<FieldError> errors = TagRules.validateScan(message, location);
        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }
        if (!TagCode.isWellFormed(code)) {
            throw scanNotFound();
        }
        Tag t = tags.findByCode(code).orElseThrow(TagService::scanNotFound);
        if (me.is(t.ownerId())) {
            throw ApiException.invalidState("Đây là nhãn của bạn. Mở \"Nhãn QR của tôi\" để xem ai đã quét.");
        }
        Instant now = clock.instant();
        TagRules.rescanWait(tags.lastScanBy(t.id(), me.id()).orElse(null), now).ifPresent(wait -> {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED",
                    "Bạn vừa nhắn cho chủ nhãn này, vui lòng chờ ít phút rồi gửi tiếp.",
                    Map.of("retryAfterSeconds", ceilSeconds(wait)));
        });
        // shortcut: đếm rồi ghi không khóa, hai request song song có thể vượt một tin; chặn quấy rối là đủ
        requireOwnerReplied(tags, t.id(), me.id());
        long scanId = tx.execute(s -> {
            long id = tags.insertScan(t.id(), me.id(), message, location, now);
            messages.insertScan(id, me.id(), new ChatRepository.Content(message, null, null), now);
            notifications.notify(t.ownerId(), NotificationType.TAG_SCANNED, t.id());
            return id;
        });
        return new ScanResult(scanId);
    }

    /** Người quét đã gửi {@link TagRules#MAX_UNANSWERED} tin mà chủ chưa trả lời → 429. */
    public static void requireOwnerReplied(TagRepository tags, UUID tagId, UUID scannerId) {
        if (tags.unansweredScannerMessages(tagId, scannerId) >= TagRules.MAX_UNANSWERED) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED",
                    "Bạn đã gửi " + TagRules.MAX_UNANSWERED + " tin mà chủ nhãn chưa trả lời. Chờ chủ nhãn trả lời rồi nhắn tiếp.");
        }
    }

    private Tag owned(Viewer me, UUID id) {
        return tags.find(id).filter(t -> me.is(t.ownerId())).orElseThrow(TagService::notFound);
    }

    private static TagDto toDto(Tag t) {
        return new TagDto(t.id(), t.label(), t.code(), vn(t.createdAt()), t.scanCount(),
                t.lastScanAt() == null ? null : vn(t.lastScanAt()));
    }

    private static ScanDto toDto(Scan s) {
        return new ScanDto(s.id(), s.message(), s.location(), vn(s.createdAt()));
    }

    private static long ceilSeconds(Duration d) {
        return (d.toMillis() + 999) / 1000;
    }

    private static ApiException notFound() {
        return ApiException.notFound("Không tìm thấy nhãn.");
    }

    private static ApiException scanNotFound() {
        return ApiException.notFound("Nhãn không tồn tại hoặc chủ đã gỡ nhãn này.");
    }
}
