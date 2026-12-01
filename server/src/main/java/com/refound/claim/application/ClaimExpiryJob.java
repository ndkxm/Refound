package com.refound.claim.application;

import java.time.Clock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** C9: hủy claim không có hành động 7 ngày, mỗi giờ và một lần khi server khởi động (như {@code ItemExpiryJob}). */
@Component
public class ClaimExpiryJob {

    private static final Logger log = LoggerFactory.getLogger(ClaimExpiryJob.class);

    private final ClaimService claims;
    private final Clock clock;

    public ClaimExpiryJob(ClaimService claims, Clock clock) {
        this.claims = claims;
        this.clock = clock;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        run();
    }

    @Scheduled(cron = "0 5 * * * *") // lệch 5 phút với job hết hạn tin
    public void run() {
        try {
            int n = claims.expireStale(clock.instant());
            if (n > 0) {
                log.info("Hết hạn claim: {} claim tự hủy", n);
            }
        } catch (RuntimeException e) {
            log.error("Job hết hạn claim lỗi", e);
        }
    }
}
