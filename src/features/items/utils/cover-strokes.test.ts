import { fitContain, normalizeRect, penWidth, toImagePoint, toWire } from './cover-strokes';

describe('penWidth', () => {
  it('giữ tỉ lệ theo cạnh dài: 5% → 0,05', () => {
    expect(penWidth(0.05)).toBe(0.05);
  });

  it('không mỏng hơn 3% dù truyền tỉ lệ nhỏ hơn', () => {
    expect(penWidth(0.01)).toBe(0.03);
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

  it('đổi tọa độ màn hình sang tỉ lệ ảnh 4000×3000: (200, 300) → ảnh (2000, 1500) → (0,5; 0,5)', () => {
    const p = toImagePoint({ x: 200, y: 300 }, fit, 4000, 3000);
    expect(p.x).toBeCloseTo(0.5);
    expect(p.y).toBeCloseTo(0.5);
  });

  it('góc dưới phải của ảnh trên màn (400, 450) → (1, 1)', () => {
    const p = toImagePoint({ x: 400, y: 450 }, fit, 4000, 3000);
    expect(p.x).toBeCloseTo(1);
    expect(p.y).toBeCloseTo(1);
  });

  it('chạm ra ngoài ảnh thì kẹp về mép: (-10, 100) → (0, 0), (500, 600) → (1, 1)', () => {
    expect(toImagePoint({ x: -10, y: 100 }, fit, 4000, 3000)).toEqual({ x: 0, y: 0 });
    expect(toImagePoint({ x: 500, y: 600 }, fit, 4000, 3000)).toEqual({ x: 1, y: 1 });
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

describe('toWire', () => {
  it('điểm của bút thành cặp [x, y], ô chữ nhật giữ nguyên', () => {
    expect(
      toWire([
        {
          kind: 'pen',
          width: 0.05,
          points: [
            { x: 0.1, y: 0.2 },
            { x: 0.3, y: 0.4 },
          ],
        },
        { kind: 'rect', x: 0, y: 0.5, width: 0.5, height: 0.25 },
      ]),
    ).toEqual([
      {
        kind: 'pen',
        width: 0.05,
        points: [
          [0.1, 0.2],
          [0.3, 0.4],
        ],
      },
      { kind: 'rect', x: 0, y: 0.5, width: 0.5, height: 0.25 },
    ]);
  });
});
