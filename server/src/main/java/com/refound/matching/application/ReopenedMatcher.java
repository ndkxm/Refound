package com.refound.matching.application;

import com.refound.item.application.ItemReopened;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Tin vừa mở lại thì chấm lại cả hai luồng đối chiếu: tin đối ứng đăng trong lúc tin bị khóa chưa từng được so với nó
 * (đối chiếu nền chỉ chạy khi một tin embed xong). Lỗi chỉ ghi log, như {@link IdentityMatcher}.
 */
@Component
public class ReopenedMatcher {

    private static final Logger log = LoggerFactory.getLogger(ReopenedMatcher.class);

    private final MatchService matcher;
    private final TransactionTemplate tx;

    public ReopenedMatcher(MatchService matcher, PlatformTransactionManager txm) {
        this.matcher = matcher;
        this.tx = new TransactionTemplate(txm);
        // sau commit, transaction cũ vẫn gắn với luồng: không tách ra thì phần ghi ở đây không được commit
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @TransactionalEventListener // AFTER_COMMIT
    public void onReopened(ItemReopened e) {
        try {
            tx.executeWithoutResult(s -> {
                matcher.matchItem(e.itemId());
                matcher.matchIdentity(e.itemId());
            });
        } catch (RuntimeException ex) {
            log.error("Đối chiếu lại tin vừa mở lỗi cho tin {}", e.itemId(), ex);
        }
    }
}
