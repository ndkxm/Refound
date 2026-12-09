import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ItemFormValues } from '@/features/items/utils/item-form-schema';
import type { TimePresetKey } from '@/features/items/utils/time-presets';
import type { ItemType } from '@/types/api';

export type Draft = Omit<ItemFormValues, 'type'> & { timePreset: TimePresetKey | null };

const empty = (type: ItemType): Draft => ({
  photos: [],
  category: '',
  sensitive: false,
  description: '',
  happenedAt: new Date().toISOString(),
  timePreset: 'now',
  location: null,
  radiusM: type === 'lost' ? 300 : null,
  question: '',
  answer: '',
  publicImages: false,
  coverConfirmed: false,
  idName: '',
  idSuffix: '',
});

type State = {
  drafts: Partial<Record<ItemType, Draft>>;
  get: (type: ItemType) => Draft;
  save: (type: ItemType, patch: Partial<Draft>) => void;
  clear: (type: ItemType) => void;
};

/**
 * Bản nháp form đăng tin, mỗi loại tin một bản, lưu xuống máy để thoát app vẫn còn (FR-ITEM-01, 08 §8.1).
 * shortcut: ảnh trong nháp là đường dẫn tạm của image-picker, hệ điều hành có thể dọn; khi đó ảnh hiện trống
 * và người dùng chọn lại. Cần giữ chắc thì chép ảnh sang thư mục của app (expo-file-system).
 */
export const useDraftStore = create<State>()(
  persist(
    (set, get) => ({
      drafts: {},
      // gộp với bản trống: nháp lưu từ bản app cũ thiếu các ô mới
      get: (type) => ({ ...empty(type), ...get().drafts[type] }),
      save: (type, patch) =>
        set((s) => ({
          drafts: { ...s.drafts, [type]: { ...(s.drafts[type] ?? empty(type)), ...patch } },
        })),
      clear: (type) =>
        set((s) => {
          const drafts = { ...s.drafts };
          delete drafts[type];
          return { drafts };
        }),
    }),
    {
      name: 'refound.drafts',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ drafts: s.drafts }),
    },
  ),
);

/** Có bản nháp đáng kể để hỏi "tiếp tục" không (đã nhập gì đó ngoài giá trị mặc định). */
export const hasContent = (d: Draft | undefined) =>
  !!d && (d.photos.length > 0 || !!d.category || d.description.trim().length > 0 || !!d.location);
