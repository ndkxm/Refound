package com.refound.item.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class IdentityHasherTest {

    static final String KEY = "khoa-thu-nghiem-khoa-thu-nghiem-0123";

    @Test
    void sameInputSameHashDifferentKeyDifferentHash() {
        IdentityHasher a = new IdentityHasher(KEY);
        assertThat(a.hash("NGUYEN DUC KIEN")).hasSize(32).isEqualTo(a.hash("NGUYEN DUC KIEN"));
        assertThat(a.hash("NGUYEN DUC KIEN")).isNotEqualTo(a.hash("NGUYEN DUC KIET"));
        assertThat(new IdentityHasher(KEY + "x").hash("N123")).isNotEqualTo(a.hash("N123"));
        assertThat(a.hash(null)).isNull();
    }

    @Test
    void rejectsShortKey() {
        assertThatThrownBy(() -> new IdentityHasher("")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> new IdentityHasher("ngan")).isInstanceOf(IllegalStateException.class);
    }
}
