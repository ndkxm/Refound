import AsyncStorage from '@react-native-async-storage/async-storage';
import { colorScheme } from 'nativewind';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemeMode = 'system' | 'light' | 'dark';

/**
 * Đặt chế độ cho cả app. colorScheme.set của NativeWind gọi Appearance.setColorScheme, nên lớp `dark:`
 * và useColorScheme() của react-native (useThemeColors, StatusBar) luôn cùng một chế độ.
 */
function apply(mode: ThemeMode) {
  // NativeWind trên web (darkMode 'media') ném lỗi khi đặt tay; app chỉ phát hành Android.
  if (Platform.OS !== 'web') colorScheme.set(mode);
}

type State = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
};

/** Lựa chọn giao diện Theo hệ thống / Sáng / Tối, lưu trên máy, không theo tài khoản. */
export const useThemeStore = create<State>()(
  persist(
    (set) => ({
      mode: 'system',
      setMode: (mode) => {
        apply(mode);
        set({ mode });
      },
    }),
    {
      name: 'refound.theme',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ mode: s.mode }),
      onRehydrateStorage: () => (s) => {
        if (s) apply(s.mode);
      },
    },
  ),
);
