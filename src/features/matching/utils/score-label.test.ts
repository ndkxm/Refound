import { scoreLabel } from './score-label';

// Ngưỡng theo 04 §4.1: ≥ 0,65 là ngưỡng thông báo, ≥ 0,45 là ngưỡng lưu ứng viên.
describe('scoreLabel', () => {
  it('ví dụ tính tay 0,776 của 04 §4.1 là "Rất giống"', () => {
    expect(scoreLabel(0.776)).toEqual({ text: 'Rất giống', tone: 'strong' });
  });

  it('đúng ngưỡng thì lấy mức cao hơn', () => {
    expect(scoreLabel(0.65).tone).toBe('strong');
    expect(scoreLabel(0.45).tone).toBe('maybe');
  });

  it('ngay dưới ngưỡng thì hạ một mức', () => {
    expect(scoreLabel(0.649)).toEqual({ text: 'Có thể', tone: 'maybe' });
    expect(scoreLabel(0.449)).toEqual({ text: 'Ít khả năng', tone: 'weak' });
    expect(scoreLabel(0).tone).toBe('weak');
  });
});
