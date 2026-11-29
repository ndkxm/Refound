import { base64ToBytes } from './base64';

describe('base64ToBytes', () => {
  it('giải đúng byte đầu của JPEG (FF D8 FF E0 → "/9j/4A==")', () => {
    expect(Array.from(base64ToBytes('/9j/4A=='))).toEqual([0xff, 0xd8, 0xff, 0xe0]);
  });

  it('chuỗi rỗng là mảng rỗng', () => {
    expect(base64ToBytes('')).toHaveLength(0);
  });
});
