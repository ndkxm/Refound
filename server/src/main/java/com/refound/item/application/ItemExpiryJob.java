package com.refound.item.application;

import com.refound.item.infrastructure.ItemRepository;
import com.refound.item.infrastructure.ItemRepository.Touched;
import com.refound.notification.application.NotificationService;
import com.refound.notification.domain.NotificationType;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Hết hạn tin (BR-07, 05 I8, I8a): mỗi giờ và một lần khi server khởi động (Render cho server ngủ, GitHub Actions
 * đánh thức mỗi ngày, 7.4). Báo trước {@link #WARN_BEFORE}, hết hạn sau {@link #TTL} không hoạt động.
 */
@Component
public class ItemExpiryJob {

    public static final Duration TTL = Duration.ofDays(30);
    public static final Duration WARN_BEFORE = Duration.ofDays(3);
    private static final Logger log = LoggerFactory.getLogger(ItemExpiryJob.class);

    private final ItemRepository items;
    private final NotificationService notifications;
    private final ApplicationEventPublisher events;
    private final TransactionTemplate tx;
    private final Clock clock;

    public ItemExpiryJob(ItemRepository items, NotificationService notifications, ApplicationEventPublisher events,
            TransactionTemplate tx, Clock clock) {
        this.items = items;
        this.notifications = notifications;
        this.events = events;
        this.tx = tx;
        this.clock = clock;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        run();
    }

    @Scheduled(cron = "0 0 * * * *")
    public void run() {
        try {
            Instant now = clock.instant();
            int expired = expire(now);
            int warned = warn(now);
            if (expired + warned > 0) {
                log.info("Hết hạn tin: {} tin hết hạn, {} tin được báo sắp hết hạn", expired, warned);
            }
        } catch (RuntimeException e) { // lượt sau thử lại
            log.error("Job hết hạn tin lỗi", e);
        }
    }

    /** I8: tin hết hạn, claim {@code submitted} của tin bị hủy (C4b qua {@link ItemWithdrawn}), báo tác giả. */
    public int expire(Instant now) {
        Integer n = tx.execute(s -> {
            List<Touched> expired = items.expire(now.minus(TTL), now);
            for (Touched t : expired) {
                events.publishEvent(new ItemWithdrawn(t.id(), ItemWithdrawn.Reason.EXPIRED));
                notifications.notify(t.authorId(), NotificationType.ITEM_EXPIRED, t.id());
            }
            return expired.size();
        });
        return n == null ? 0 : n;
    }

    /** I8a: báo "sắp hết hạn" một lần; tin có hoạt động lại thì {@code expiry_warned_at} bị xóa và báo lại được. */
    public int warn(Instant now) {
        Integer n = tx.execute(s -> {
            List<Touched> warned = items.markExpiryWarned(now.minus(TTL).plus(WARN_BEFORE), now);
            warned.forEach(t -> notifications.notify(t.authorId(), NotificationType.ITEM_EXPIRING, t.id()));
            return warned.size();
        });
        return n == null ? 0 : n;
    }
}
