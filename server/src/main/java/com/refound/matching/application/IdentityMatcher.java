package com.refound.matching.application;

import com.refound.item.application.IdentityChanged;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * 13.4: tin giấy tờ vừa tạo hoặc đổi danh mục / nhận diện thì đối chiếu ngay sau commit, không chờ embedding. Lỗi chỉ
 * ghi log: tin đã lưu xong, không để request báo lỗi vì phần đối chiếu.
 */
@Component
public class IdentityMatcher {

    private static final Logger log = LoggerFactory.getLogger(IdentityMatcher.class);

    private final MatchService matcher;
    private final TransactionTemplate tx;

    public IdentityMatcher(MatchService matcher, PlatformTransactionManager txm) {
        this.matcher = matcher;
        this.tx = new TransactionTemplate(txm);
        // sau commit, transaction cũ vẫn gắn với luồng: không tách ra thì phần ghi ở đây không được commit
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @TransactionalEventListener // AFTER_COMMIT
    public void onIdentityChanged(IdentityChanged e) {
        try {
            tx.executeWithoutResult(s -> matcher.matchIdentity(e.itemId()));
        } catch (RuntimeException ex) {
            log.error("Đối chiếu nhận diện lỗi cho tin {}", e.itemId(), ex);
        }
    }
}
