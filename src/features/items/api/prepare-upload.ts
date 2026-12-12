import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { t } from '@/i18n';

import { base64ToBytes } from '../utils/base64';
import { FULL_MAX, resizePlan, THUMB_MAX } from '../utils/resize-plan';

/** Trả byte JPEG (không phải đường dẫn file): `expo/fetch` của SDK 58 không đọc được phần `{ uri }`. */
async function resizeTo(uri: string, width: number, height: number, max: number, compress: number) {
  const ctx = ImageManipulator.manipulate(uri);
  // shortcut: thiếu kích thước gốc (hiếm) thì ép cạnh rộng về `max`, có thể phóng to ảnh rất nhỏ.
  const size = width && height ? resizePlan(width, height, max) : { width: max };
  if (!('height' in size) || size.width !== width || size.height !== height) ctx.resize(size);
  const image = await ctx.renderAsync();
  const result = await image.saveAsync({ compress, format: SaveFormat.JPEG, base64: true });
  if (!result.base64) throw new Error(t('Không đọc được ảnh sau khi thu nhỏ'));
  return base64ToBytes(result.base64);
}

/** Chỉ ảnh lớn 1024 px, cho ảnh tìm kiếm (server nhận tối đa 1 MB). */
export const prepareFull = (photo: { uri: string; width: number; height: number }) =>
  resizeTo(photo.uri, photo.width, photo.height, FULL_MAX, 0.8);

/**
 * Ảnh lớn 1024 px và ảnh nhỏ 512 px, JPEG (ADR-14). Thu ở máy để server khỏi tốn RAM.
 * shortcut: chưa đo dung lượng sau nén; 1024 px chất lượng 0,8 thường 150–400 KB, dưới giới hạn 1 MB
 * khá xa. Nếu server trả 413 thì hạ `compress`.
 */
export async function prepareUpload(photo: { uri: string; width: number; height: number }) {
  const [full, thumb] = await Promise.all([
    prepareFull(photo),
    resizeTo(photo.uri, photo.width, photo.height, THUMB_MAX, 0.7),
  ]);
  return { full, thumb };
}
