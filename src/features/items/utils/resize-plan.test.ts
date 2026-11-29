import { resizePlan } from './resize-plan';

describe('resizePlan', () => {
  it('thu cạnh dài về đúng giới hạn, giữ tỉ lệ', () => {
    expect(resizePlan(4000, 3000, 1024)).toEqual({ width: 1024, height: 768 });
    expect(resizePlan(4032, 3024, 1024)).toEqual({ width: 1024, height: 768 });
    expect(resizePlan(3000, 4000, 512)).toEqual({ width: 384, height: 512 });
  });

  it('làm tròn cạnh ngắn: 333 × 512/1000 = 170,496 → 170', () => {
    expect(resizePlan(1000, 333, 512)).toEqual({ width: 512, height: 170 });
  });

  it('ảnh đã nhỏ hơn giới hạn thì giữ nguyên, không phóng to', () => {
    expect(resizePlan(800, 600, 1024)).toEqual({ width: 800, height: 600 });
    expect(resizePlan(1024, 1024, 1024)).toEqual({ width: 1024, height: 1024 });
  });
});
