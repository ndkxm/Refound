import { create } from 'zustand';

import type { GeoPoint } from '@/types/api';

type State = { point: GeoPoint | null; set: (point: GeoPoint | null) => void };

/** Chỗ chọn trên bản đồ cho tab Tìm kiếm; tách khỏi bản nháp đăng tin, không lưu xuống máy. */
export const useSearchLocation = create<State>()((set) => ({
  point: null,
  set: (point) => set({ point }),
}));
