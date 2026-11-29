import { useMutation } from '@tanstack/react-query';

import { prepareFull } from '@/features/items/api/prepare-upload';
import type { Photo } from '@/features/items/utils/item-form-schema';

import { search, type SearchParams } from '../api/search-api';

/**
 * Tìm là một lần bấm nút (có ảnh gửi kèm) nên dùng mutation, không cache kết quả:
 * tin mới đăng phải hiện ngay ở lần tìm sau.
 */
export function useSearch() {
  return useMutation({
    mutationFn: async ({ params, photo }: { params: SearchParams; photo: Photo | null }) =>
      search(params, photo ? await prepareFull(photo) : undefined),
  });
}
