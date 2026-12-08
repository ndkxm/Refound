import { isTagCode, parseTagQr, tagQr } from './tag-qr';

const CODE = 'Ab-_0123456789xy';

describe('tagQr / parseTagQr', () => {
  it('đọc lại đúng mã đã in', () => {
    expect(tagQr(CODE)).toBe('refound://tag/Ab-_0123456789xy');
    expect(parseTagQr(tagQr(CODE))).toBe(CODE);
    expect(parseTagQr(`  ${tagQr(CODE)}\n`)).toBe(CODE);
  });

  it('bỏ qua QR không phải nhãn Refound', () => {
    expect(parseTagQr('https://refound.app/tag/Ab-_0123456789xy')).toBeNull();
    expect(parseTagQr('refound://handover/abc')).toBeNull();
    expect(parseTagQr('refound://tag/short')).toBeNull();
    expect(parseTagQr('refound://tag/Ab-_0123456789xy/extra')).toBeNull();
    expect(parseTagQr('')).toBeNull();
  });
});

describe('isTagCode', () => {
  it('chỉ nhận chuỗi 16 ký tự base64url', () => {
    expect(isTagCode(CODE)).toBe(true);
    expect(isTagCode('Ab-_0123456789x')).toBe(false);
    expect(isTagCode('Ab-_0123456789x=')).toBe(false);
    expect(isTagCode(['Ab-_0123456789xy'])).toBe(false);
    expect(isTagCode(undefined)).toBe(false);
  });
});
