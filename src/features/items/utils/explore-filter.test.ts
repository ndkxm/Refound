import { filterKey, hasExtraFilter, periodFrom } from './explore-filter';

// Mốc: 01/12/2026 09:30 giờ Việt Nam = 02:30 UTC.
const now = new Date(Date.UTC(2026, 11, 1, 2, 30, 0));

describe('periodFrom', () => {
  it('"Mọi lúc" không gửi from', () => {
    expect(periodFrom('any', now)).toBeUndefined();
  });

  it('lùi đúng khoảng, ghi theo giờ Việt Nam', () => {
    expect(periodFrom('24h', now)).toBe('2026-11-30T09:30:00+07:00');
    expect(periodFrom('7d', now)).toBe('2026-11-24T09:30:00+07:00');
    // 30 ngày trước 01/12 là 01/11.
    expect(periodFrom('30d', now)).toBe('2026-11-01T09:30:00+07:00');
  });
});

describe('filterKey, hasExtraFilter', () => {
  it('khóa cache tách theo từng phần của bộ lọc', () => {
    expect(filterKey({ period: 'any' })).toEqual(['all', 'all', 'any']);
    expect(filterKey({ type: 'lost', category: 'headphones', period: '7d' })).toEqual([
      'lost',
      'headphones',
      '7d',
    ]);
  });

  it('chỉ loại tin thì chưa tính là lọc thêm', () => {
    expect(hasExtraFilter({ type: 'found', period: 'any' })).toBe(false);
    expect(hasExtraFilter({ category: 'wallet', period: 'any' })).toBe(true);
    expect(hasExtraFilter({ period: '24h' })).toBe(true);
  });
});
