package com.refound.chat.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.refound.common.ApiException;
import com.refound.support.FakeStorage;
import org.junit.jupiter.api.Test;

class ChatImageTest {

    @Test
    void failedSaveDeletesUploadedImage() {
        FakeStorage storage = new FakeStorage();
        String path = ChatService.upload(storage, "claims/x", new byte[] {1});
        assertThat(storage.file(path)).isNotNull();

        assertThatThrownBy(() -> ChatService.saveImage(storage, path, p -> {
            throw ApiException.invalidState("Claim vừa đóng");
        })).isInstanceOf(ApiException.class);
        assertThat(storage.file(path)).isNull();
    }
}
