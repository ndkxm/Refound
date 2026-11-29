import type { Query } from '@tanstack/react-query';

import { shouldPersist } from './query-client';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const q = (queryKey: unknown[], status: 'success' | 'error' = 'success') =>
  ({ queryKey, state: { status } }) as unknown as Pick<Query, 'queryKey' | 'state'>;

describe('shouldPersist', () => {
  it('lưu danh sách, chi tiết, tin của tôi, danh mục', () => {
    expect(shouldPersist(q(['items', 'feed', 'all']))).toBe(true);
    expect(shouldPersist(q(['items', 'detail', 'a1']))).toBe(true);
    expect(shouldPersist(q(['items', 'mine']))).toBe(true);
    expect(shouldPersist(q(['categories']))).toBe(true);
  });

  it('không lưu câu hỏi kín, tin theo khung bản đồ, vị trí', () => {
    expect(shouldPersist(q(['items', 'secret', 'a1']))).toBe(false);
    expect(shouldPersist(q(['items', 'map', 'all', '1,2,3,4']))).toBe(false);
    expect(shouldPersist(q(['current-location']))).toBe(false);
  });

  it('không lưu query đang lỗi', () => {
    expect(shouldPersist(q(['items', 'feed', 'all'], 'error'))).toBe(false);
  });
});
