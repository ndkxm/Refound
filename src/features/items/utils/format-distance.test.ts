import { distanceMeters, formatDistance } from './format-distance';

describe('formatDistance', () => {
  it('dưới 1 km làm tròn tới 10 m', () => {
    expect(formatDistance(4)).toBe('dưới 10 m');
    expect(formatDistance(124)).toBe('120 m');
    expect(formatDistance(125)).toBe('130 m');
    expect(formatDistance(994)).toBe('990 m');
  });

  it('1–10 km một chữ số thập phân, dấu phẩy, bỏ ",0"', () => {
    expect(formatDistance(995)).toBe('1 km');
    expect(formatDistance(1000)).toBe('1 km');
    expect(formatDistance(1234)).toBe('1,2 km');
    expect(formatDistance(9960)).toBe('10 km');
  });

  it('từ 10 km làm tròn tới km', () => {
    expect(formatDistance(12_400)).toBe('12 km');
  });
});

describe('distanceMeters', () => {
  it('0,01 độ vĩ ≈ 1112 m (R = 6 371 km: 0,01 × π/180 × 6 371 000 = 1111,95)', () => {
    const d = distanceMeters({ lat: 10.87, lng: 106.803 }, { lat: 10.88, lng: 106.803 });
    expect(d).toBeCloseTo(1111.95, 0);
  });

  it('cùng một điểm là 0', () => {
    expect(distanceMeters({ lat: 10.87, lng: 106.8 }, { lat: 10.87, lng: 106.8 })).toBe(0);
  });
});
