import { formatDateTime, formatRelative, toVnIso } from './format-time';

// Mốc tính tay: 29/11/2026 14:05 giờ Việt Nam = 07:05 UTC.
const now = new Date(Date.UTC(2026, 10, 29, 7, 5, 0));
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
const MIN = 60_000;
const HOUR = 60 * MIN;

describe('toVnIso', () => {
  it('ghi giờ Việt Nam kèm +07:00', () => {
    expect(toVnIso(now)).toBe('2026-11-29T14:05:00+07:00');
  });

  it('sang ngày mới khi UTC còn ở hôm trước', () => {
    expect(toVnIso(new Date(Date.UTC(2026, 10, 29, 20, 0, 0)))).toBe('2026-11-30T03:00:00+07:00');
  });
});

describe('formatRelative', () => {
  it('dưới 1 phút và thời điểm hơi lệch về tương lai là "Vừa xong"', () => {
    expect(formatRelative(ago(30_000), now)).toBe('Vừa xong');
    expect(formatRelative(ago(-2 * MIN), now)).toBe('Vừa xong');
  });

  it('phút và giờ', () => {
    expect(formatRelative(ago(5 * MIN), now)).toBe('5 phút trước');
    expect(formatRelative(ago(59 * MIN), now)).toBe('59 phút trước');
    expect(formatRelative(ago(3 * HOUR), now)).toBe('3 giờ trước');
  });

  it('từ 6 giờ trở lên: hôm nay / hôm qua theo lịch Việt Nam', () => {
    // 14:05 − 7 giờ = 07:05 cùng ngày
    expect(formatRelative(ago(7 * HOUR), now)).toBe('Hôm nay, 07:05');
    // 14:05 − 20 giờ = 18:05 ngày 28/11
    expect(formatRelative(ago(20 * HOUR), now)).toBe('Hôm qua, 18:05');
  });

  it('xa hơn: ngày/tháng, khác năm thì thêm năm', () => {
    // 14:05 29/11 − 3 ngày = 14:05 26/11
    expect(formatRelative(ago(72 * HOUR), now)).toBe('26/11, 14:05');
    expect(formatRelative('2025-12-31T23:00:00+07:00', now)).toBe('31/12/2025');
  });
});

describe('formatDateTime', () => {
  it('giờ:phút, ngày/tháng/năm theo giờ Việt Nam', () => {
    expect(formatDateTime('2026-11-29T07:05:00Z')).toBe('14:05, 29/11/2026');
  });
});
