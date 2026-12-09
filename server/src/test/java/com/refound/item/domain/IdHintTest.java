package com.refound.item.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** Gợi ý che bớt công khai (13.3). Đáp án tính tay ở bảng của 13-giay-to.md. */
class IdHintTest {

    @ParameterizedTest(name = "[{0}] → [{1}]")
    @CsvSource(delimiter = '|', nullValues = "NULL", value = {
        "Nguyễn Đức Kiên        | N*** Đ*** K***",
        "'  trần   thị ánh  '   | T*** T*** Á***",
        "Lê                     | L***",
        "Nguyễn Kiên | N*** K***", // NFD vẫn ra chữ cái đầu đúng
        "'   '                  | NULL",
        "NULL                   | NULL",
        "123 Lan                | L***",          // bỏ từ không bắt đầu bằng chữ cái
    })
    void of(String fullName, String expected) {
        assertThat(IdHint.of(fullName)).isEqualTo(expected);
    }
}
