import { heatFeatures, hourLabel } from './heat-features';

describe('heatFeatures', () => {
  // Tính tay: weight = min(1, 0,3 + 0,7 × (count − 3) / 7).
  // 3 tin → 0,3; 10 tin → 0,3 + 0,7 = 1; 6,5 tin → 0,3 + 0,35 = 0,65; 25 tin → chặn ở 1.
  it('đổi ô thành điểm [lng, lat] kèm trọng số', () => {
    const fc = heatFeatures([
      { lat: 10.87, lng: 106.8, count: 3 },
      { lat: 10.88, lng: 106.81, count: 10 },
      { lat: 10.89, lng: 106.82, count: 25 },
    ]);
    expect(fc.features.map((f) => f.geometry.coordinates)).toEqual([
      [106.8, 10.87],
      [106.81, 10.88],
      [106.82, 10.89],
    ]);
    expect(fc.features.map((f) => f.properties?.weight)).toEqual([0.3, 1, 1]);
  });

  it('trọng số tăng tuyến tính giữa 3 và 10 tin', () => {
    const [f] = heatFeatures([{ lat: 0, lng: 0, count: 6.5 }]).features;
    expect(f.properties?.weight).toBeCloseTo(0.65);
  });

  it('không có ô nào thì rỗng', () => {
    expect(heatFeatures([]).features).toEqual([]);
  });
});

describe('hourLabel', () => {
  it('cả ngày và từng khung giờ', () => {
    expect(hourLabel(null)).toBe('Cả ngày');
    expect(hourLabel(0)).toBe('0–1 giờ');
    expect(hourLabel(23)).toBe('23–24 giờ');
  });
});
