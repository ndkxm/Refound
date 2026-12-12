// Ảnh phóng bằng transform [translate, scale] quanh tâm khung: điểm p (tính từ tâm) hiện ở vị trí t + s·p.
// Các hàm chạy cả trên luồng UI (worklet) lẫn trong Jest.

/**
 * Độ dịch mới khi chụm: điểm ảnh nằm dưới ngón tay lúc bắt đầu (`origin`, độ dịch lúc đó `start`) đi theo
 * ngón tay tới `focal` khi ảnh phóng thêm `k` lần so với lúc bắt đầu. Mọi tọa độ tính từ tâm khung.
 */
export function zoomOffset(focal: number, origin: number, start: number, k: number) {
  'worklet';
  return focal - k * (origin - start);
}

/**
 * Kích thước ảnh hiện trong khung với `contentFit="contain"` (thu vừa khung, giữ tỉ lệ). Chưa biết kích thước
 * ảnh (chưa tải xong) thì coi như ảnh lấp đầy khung.
 */
export function containSize(imageW: number, imageH: number, frameW: number, frameH: number) {
  'worklet';
  if (!imageW || !imageH) return { width: frameW, height: frameH };
  const fit = Math.min(frameW / imageW, frameH / imageH);
  return { width: imageW * fit, height: imageH * fit };
}

/**
 * Giới hạn độ dịch theo một trục: ảnh cạnh `content` phóng `scale` lần trong khung cạnh `frame` chỉ dịch tới khi
 * mép ảnh chạm mép khung; ảnh còn nhỏ hơn khung thì nằm giữa.
 */
export function clampOffset(t: number, scale: number, content: number, frame: number) {
  'worklet';
  const max = (content * scale - frame) / 2;
  return max <= 0 ? 0 : Math.min(Math.max(t, -max), max);
}
