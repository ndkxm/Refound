import { z } from 'zod';

import { t } from '@/i18n';

/** Hàm chứ không phải chuỗi: schema tạo lúc nạp file, còn câu lỗi phải theo ngôn ngữ lúc kiểm. */
const lengthError = { error: () => t('Tên hiển thị dài 2–40 ký tự') };

// Khớp UpdateMeRequest ở server: bỏ khoảng trắng hai đầu rồi dài 2–40 (đếm như String.length của Java).
export const profileSchema = z.object({
  displayName: z.string().trim().min(2, lengthError).max(40, lengthError),
});

export type ProfileForm = z.infer<typeof profileSchema>;
