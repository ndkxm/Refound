import AsyncStorage from '@react-native-async-storage/async-storage';
import { colorScheme } from 'nativewind';

import { useThemeStore } from './theme-store';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('nativewind', () => ({ colorScheme: { set: jest.fn() } }));

describe('useThemeStore', () => {
  it('mặc định theo hệ thống', () => {
    expect(useThemeStore.getState().mode).toBe('system');
  });

  it('đổi chế độ thì áp dụng ngay và lưu xuống máy', async () => {
    useThemeStore.getState().setMode('dark');

    expect(colorScheme.set).toHaveBeenLastCalledWith('dark');
    expect(useThemeStore.getState().mode).toBe('dark');
    const saved = JSON.parse((await AsyncStorage.getItem('refound.theme')) ?? '{}') as {
      state: { mode: string };
    };
    expect(saved.state.mode).toBe('dark');
  });

  it('mở lại app thì áp dụng lựa chọn đã lưu', async () => {
    await AsyncStorage.setItem(
      'refound.theme',
      JSON.stringify({ state: { mode: 'light' }, version: 0 }),
    );
    jest.mocked(colorScheme.set).mockClear();

    await useThemeStore.persist.rehydrate();

    expect(useThemeStore.getState().mode).toBe('light');
    expect(colorScheme.set).toHaveBeenCalledWith('light');
  });
});
