import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Language = 'vi' | 'en';

type State = {
  language: Language;
  /** Đã đọc xong lựa chọn lưu trên máy (kể cả khi đọc lỗi); trước đó `_layout` giữ splash. */
  ready: boolean;
  setLanguage: (language: Language) => void;
};

/** Ngôn ngữ hiển thị, lưu trên máy, không theo tài khoản. Mặc định tiếng Việt, không đoán theo ngôn ngữ máy. */
export const useLanguageStore = create<State>()(
  persist(
    (set) => ({
      language: 'vi',
      ready: false,
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'refound.language',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ language: s.language }),
      onRehydrateStorage: () => () => useLanguageStore.setState({ ready: true }),
    },
  ),
);
