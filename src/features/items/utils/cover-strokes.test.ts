import { fitContain, normalizeRect, penWidth, toImagePoint } from './cover-strokes';

describe('penWidth', () => {
  it('tính theo cạnh dài ảnh: 4000 × 3% = 120, 4000 × 5% = 200', () => {
    expect(penWidth(4000, 3000, 0.03)).toBeCloseTo(120);
    expect(penWidth(3000, 4000, 0.05)).toBeCloseTo(200);
  });

  it('không mỏng hơn 3% cạnh dài dù truyền tỉ lệ nhỏ hơn: 1000 × 3% = 30', () => {
    expect(penWidth(1000, 500, 0.01)).toBeCloseTo(30);
  });
});

describe('fitContain', () => {
  it('ảnh ngang 4000×3000 trong khung 400×600: tỉ lệ 0,1, hiện 400×300, lề trên 150', () => {
    expect(fitContain(4000, 3000, 400, 600)).toEqual({ scale: 0.1, dx: 0, dy: 150 });
  });

  it('ảnh dọc 3000×4000 trong khung 400×400: tỉ lệ 0,1, hiện 300×400, lề trái 50', () => {
    expect(fitContain(3000, 4000, 400, 400)).toEqual({ scale: 0.1, dx: 50, dy: 0 });
  });
});

describe('toImagePoint', () => {
  const fit = { scale: 0.1, dx: 0, dy: 150 };

  it('đổi tọa độ màn hình sang tọa độ ảnh: (200, 300) → (2000, 1500)', () => {
    const p = toImagePoint({ x: 200, y: 300 }, fit, 4000, 3000);
    expect(p.x).toBeCloseTo(2000);
    expect(p.y).toBeCloseTo(1500);
  });

  it('góc dưới phải của ảnh trên màn (400, 450) → (4000, 3000)', () => {
    const p = toImagePoint({ x: 400, y: 450 }, fit, 4000, 3000);
    expect(p.x).toBeCloseTo(4000);
    expect(p.y).toBeCloseTo(3000);
  });

  it('chạm ra ngoài ảnh thì kẹp về mép: (-10, 100) → (0, 0), (500, 600) → (4000, 3000)', () => {
    expect(toImagePoint({ x: -10, y: 100 }, fit, 4000, 3000)).toEqual({ x: 0, y: 0 });
    expect(toImagePoint({ x: 500, y: 600 }, fit, 4000, 3000)).toEqual({ x: 4000, y: 3000 });
  });
});

describe('normalizeRect', () => {
  it('kéo xuôi: (100, 50) → (300, 200) thành ô 200×150', () => {
    expect(normalizeRect({ x: 100, y: 50 }, { x: 300, y: 200 })).toEqual({
      x: 100,
      y: 50,
      width: 200,
      height: 150,
    });
  });

  it('kéo ngược: (300, 200) → (100, 50) cho cùng ô 200×150', () => {
    expect(normalizeRect({ x: 300, y: 200 }, { x: 100, y: 50 })).toEqual({
      x: 100,
      y: 50,
      width: 200,
      height: 150,
    });
  });

  it('kéo chéo ngược một trục: (300, 50) → (100, 200)', () => {
    expect(normalizeRect({ x: 300, y: 50 }, { x: 100, y: 200 })).toEqual({
      x: 100,
      y: 50,
      width: 200,
      height: 150,
    });
  });
});
