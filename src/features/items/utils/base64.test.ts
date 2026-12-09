import { base64ToBytes, bytesToBase64 } from './base64';

describe('base64ToBytes', () => {
  it('giải đúng byte đầu của JPEG (FF D8 FF E0 → "/9j/4A==")', () => {
    expect(Array.from(base64ToBytes('/9j/4A=='))).toEqual([0xff, 0xd8, 0xff, 0xe0]);
  });

  it('chuỗi rỗng là mảng rỗng', () => {
    expect(base64ToBytes('')).toHaveLength(0);
  });
});

describe('bytesToBase64', () => {
  it('mã hóa ngược lại đúng chuỗi ban đầu', () => {
    expect(bytesToBase64(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('/9j/4A==');
    expect(bytesToBase64(base64ToBytes('SGVsbG8='))).toBe('SGVsbG8=');
  });
});
