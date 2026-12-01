import { handoverQr, parseHandoverQr } from './parse-handover-qr';

const CLAIM = '3f2b8c1e-9a4d-4e5f-8b6a-1c2d3e4f5a6b';
// mã 16 byte base64url không đệm = 22 ký tự (HandoverCode ở server)
const CODE = 'q8Z_x-3kL0aB9cD2eF4gHw';

describe('parseHandoverQr', () => {
  it('đọc lại đúng chuỗi do handoverQr tạo', () => {
    expect(parseHandoverQr(handoverQr(CLAIM, CODE))).toEqual({ claimId: CLAIM, code: CODE });
  });

  it('bỏ khoảng trắng thừa, chuẩn hóa id về chữ thường', () => {
    expect(parseHandoverQr(`  refound:handover:${CLAIM.toUpperCase()}:${CODE}\n`)).toEqual({
      claimId: CLAIM,
      code: CODE,
    });
  });

  it('QR khác hoặc hỏng → null', () => {
    expect(parseHandoverQr('https://example.com')).toBeNull();
    expect(parseHandoverQr(`refound:handover:${CLAIM}`)).toBeNull();
    expect(parseHandoverQr(`refound:handover:khong-phai-uuid:${CODE}`)).toBeNull();
    expect(parseHandoverQr(`refound:handover:${CLAIM}:co dau cach`)).toBeNull();
    expect(parseHandoverQr(`refound:other:${CLAIM}:${CODE}`)).toBeNull();
  });
});
