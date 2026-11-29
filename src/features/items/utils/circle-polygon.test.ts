import { circlePolygon } from './circle-polygon';

describe('circlePolygon', () => {
  const ring = (radius: number) => {
    const geom = circlePolygon({ lat: 10.87, lng: 106.8 }, radius, 4).geometry;
    if (geom.type !== 'Polygon') throw new Error('không phải Polygon');
    return geom.coordinates[0];
  };

  it('điểm đầu ở phía bắc, lệch 1111,95 m = 0,01 độ vĩ', () => {
    const [lng, lat] = ring(1111.95)[0];
    expect(lng).toBeCloseTo(106.8, 6);
    expect(lat).toBeCloseTo(10.88, 4);
  });

  it('khép kín: điểm cuối trùng điểm đầu, 4 bước cho 5 điểm', () => {
    const r = ring(300);
    expect(r).toHaveLength(5);
    expect(r[4][0]).toBeCloseTo(r[0][0], 9);
    expect(r[4][1]).toBeCloseTo(r[0][1], 9);
  });

  it('kinh độ giãn theo 1/cos(vĩ độ): điểm phía đông lệch 0,01/cos(10,87°) ≈ 0,010182 độ', () => {
    const [lng] = ring(1111.95)[1];
    expect(lng - 106.8).toBeCloseTo(0.010182, 5);
  });
});
