package com.refound.auth.application;

import com.refound.auth.domain.User;
import com.refound.auth.infrastructure.IdentityVerifier;
import com.refound.auth.infrastructure.IdentityVerifier.InvalidIdentityTokenException;
import com.refound.auth.infrastructure.UserRepository;
import com.refound.common.ApiException;
import com.refound.common.storage.StorageClient;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Xóa tài khoản (FR-AUTH-04, cách làm ở van-de V16). Không xóa dòng {@code users}: claim, bàn giao và tin nhắn của
 * người kia còn trỏ tới, nên ẩn danh hóa thay vì xóa.
 */
@Service
public class AccountDeletionService {

    static final String DELETED_NAME = "Người dùng đã xóa";

    private final IdentityVerifier verifier;
    private final UserRepository users;
    private final StorageClient storage;
    private final TransactionTemplate tx;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public AccountDeletionService(IdentityVerifier verifier, UserRepository users, StorageClient storage,
            TransactionTemplate tx, ApplicationEventPublisher events, Clock clock) {
        this.verifier = verifier;
        this.events = events;
        this.users = users;
        this.storage = storage;
        this.tx = tx;
        this.clock = clock;
    }

    /**
     * {@code idToken} là Firebase ID token vừa lấy lại (người dùng chọn lại tài khoản Google): một JWT của app bị lộ
     * không đủ để xóa tài khoản. Lỗi trả 403, không phải 401, để app không tự đăng xuất người dùng.
     */
    public void delete(UUID userId, String idToken) {
        String uid;
        try {
            uid = verifier.verify(idToken).uid();
        } catch (InvalidIdentityTokenException e) {
            throw ApiException.forbidden("Xác nhận Google không hợp lệ hoặc đã hết hạn, vui lòng thử lại.");
        }
        User user = users.findById(userId).orElseThrow(() -> ApiException.unauthenticated("Tài khoản không còn tồn tại."));
        if (!user.firebaseUid().equals(uid)) {
            throw ApiException.forbidden("Tài khoản Google vừa chọn không phải tài khoản đang đăng nhập.");
        }
        // firebase_uid đổi sang giá trị ngẫu nhiên: đăng nhập lại bằng Google đó sẽ tạo tài khoản mới từ đầu.
        List<String> images = tx.execute(s -> {
            events.publishEvent(new AccountDeleting(userId)); // còn bàn giao dở thì 409, không xóa gì
            return users.deleteAccount(userId, "deleted:" + UUID.randomUUID(), DELETED_NAME, clock.instant());
        });
        storage.delete(images); // sau commit: transaction rollback thì ảnh vẫn còn
    }
}
