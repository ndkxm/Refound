package com.refound.item.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** Chuẩn hóa họ tên, 4 ký tự cuối trước khi băm (13.4). Đáp án tính tay ở bảng chuẩn hóa của 13-giay-to.md. */
class IdentityNormalizerTest {

    @ParameterizedTest(name = "[{0}] → [{1}]")
    @CsvSource(delimiter = '|', nullValues = "NULL", value = {
        "'  nguyễn   đức KIÊN ' | NGUYEN DUC KIEN",
        "Nguyễn Đức Kiên       | NGUYEN DUC KIEN",
        "TRẦN THỊ ÁNH          | TRAN THI ANH",
        "Lê-Văn  Đạt           | LE VAN DAT",   // dấu gạch nối coi như dấu cách
        "Ngô\tThừa  Ân         | NGO THUA AN",
        "1234                  | NULL",          // không có chữ cái
        "'   '                 | NULL",
        "NULL                  | NULL",
    })
    void name(String raw, String expected) {
        assertThat(IdentityNormalizer.name(raw)).isEqualTo(expected);
    }

    /** Cùng một tên gõ dạng tổ hợp (NFD, bàn phím một số máy) cho cùng kết quả với dạng dựng sẵn (NFC). */
    @ParameterizedTest
    @CsvSource({"Nguyễn Đưc Kiên"})
    void decomposedInputSameAsComposed(String nfd) {
        assertThat(IdentityNormalizer.name(nfd)).isEqualTo("NGUYEN DUC KIEN");
    }

    @ParameterizedTest(name = "[{0}] → [{1}]")
    @CsvSource(delimiter = '|', nullValues = "NULL", value = {
        "B21DCCN-123     | N123",
        "0790 1234 5678  | 5678",
        "b21dccn123      | N123",
        "5678            | 5678",
        "12-3            | NULL",  // chỉ 3 ký tự chữ/số
        "'  '            | NULL",
        "NULL            | NULL",
    })
    void suffix(String raw, String expected) {
        assertThat(IdentityNormalizer.suffix(raw)).isEqualTo(expected);
    }
}
