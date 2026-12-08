import { clampOffset, containSize, zoomOffset } from './zoom';

describe('zoomOffset', () => {
  it('giữ điểm dưới ngón tay đứng yên khi phóng từ 1× lên 2×', () => {
    // điểm 100 từ tâm: sau khi phóng hiện ở -100 + 2·100 = 100
    expect(zoomOffset(100, 100, 0, 2)).toBe(-100);
  });

  it('phóng tiếp khi ảnh đang 2× và đã dịch', () => {
    // điểm ảnh dưới ngón: (50 - (-100)) / 2 = 75; lên 3×: -175 + 3·75 = 50
    expect(zoomOffset(50, 50, -100, 1.5)).toBe(-175);
  });

  it('ngón tay di chuyển khi chưa đổi tỉ lệ thì ảnh đi theo', () => {
    expect(zoomOffset(80, 50, -100, 1)).toBe(-70);
  });
});

describe('containSize', () => {
  it('ảnh ngang 1000×500 trong khung dọc 400×800 thu còn 400×200', () => {
    expect(containSize(1000, 500, 400, 800)).toEqual({ width: 400, height: 200 });
  });

  it('ảnh dọc 600×1200 trong khung 400×600 thu còn 300×600', () => {
    expect(containSize(600, 1200, 400, 600)).toEqual({ width: 300, height: 600 });
  });

  it('chưa biết kích thước ảnh thì lấy khung', () => {
    expect(containSize(0, 0, 400, 800)).toEqual({ width: 400, height: 800 });
  });
});

describe('clampOffset', () => {
  it('ảnh rộng bằng khung 400, phóng 2× thì dịch được 200 mỗi bên', () => {
    expect(clampOffset(500, 2, 400, 400)).toBe(200);
    expect(clampOffset(-500, 2, 400, 400)).toBe(-200);
    expect(clampOffset(120, 2, 400, 400)).toBe(120);
  });

  it('ảnh cao 200 trong khung 800: phóng 2× vẫn nhỏ hơn khung nên không dịch dọc', () => {
    expect(clampOffset(150, 2, 200, 800)).toBe(0);
  });

  it('ảnh cao 200 trong khung 800, phóng 6× (1200) thì dịch được (1200 - 800) / 2 = 200', () => {
    expect(clampOffset(-300, 6, 200, 800)).toBe(-200);
  });

  it('ảnh không phóng thì không dịch', () => {
    expect(clampOffset(-50, 1, 400, 400)).toBe(0);
  });
});
