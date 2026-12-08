import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager, type Query } from '@tanstack/react-query';

import { shouldPersist } from './query-client';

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

describe('onlineManager nối với NetInfo', () => {
  // Hàm query-client.ts đăng ký với NetInfo lúc import (NetInfo là bản giả trong jest.setup.ts).
  const emit = (isConnected: boolean | null) => {
    const listener = jest.mocked(NetInfo.addEventListener).mock.calls[0][0];
    listener({ isConnected } as NetInfoState);
  };

  afterEach(() => onlineManager.setOnline(true));

  it('mất kết nối thì offline, có lại thì online', () => {
    emit(false);
    expect(onlineManager.isOnline()).toBe(false);
    emit(true);
    expect(onlineManager.isOnline()).toBe(true);
  });

  it('chưa đo xong (null) thì coi như có mạng', () => {
    emit(false);
    emit(null);
    expect(onlineManager.isOnline()).toBe(true);
  });
});
