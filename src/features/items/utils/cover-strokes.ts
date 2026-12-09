/** Mọi tọa độ, độ dày ở đây tính theo pixel ảnh gốc, không theo màn hình (13 §13.2). */
export type Point = { x: number; y: number };

export type CoverMark =
  | { kind: 'pen'; width: number; points: Point[] }
  | { kind: 'rect'; x: number; y: number; width: number; height: number };

/** Mỏng / vừa / dày theo cạnh dài ảnh; mỏng nhất 3%, mặc định 5% (13 §13.2). */
export const PEN_RATIOS = [0.03, 0.05, 0.08] as const;
export const DEFAULT_PEN_RATIO = 0.05;

/** Màu che cố định, không theo giao diện sáng/tối: đen đặc, không trong suốt. */
export const COVER_COLOR = '#000000';

/** Độ dày nét theo cạnh dài ảnh, không nhỏ hơn 3% để không để lại khe hở. */
export function penWidth(imageWidth: number, imageHeight: number, ratio: number) {
  return Math.max(imageWidth, imageHeight) * Math.max(ratio, PEN_RATIOS[0]);
}

/** Ảnh vừa khít khung (contain), căn giữa: tỉ lệ thu và lề trái/trên trên màn hình. */
export function fitContain(
  imageWidth: number,
  imageHeight: number,
  boxWidth: number,
  boxHeight: number,
) {
  const scale = Math.min(boxWidth / imageWidth, boxHeight / imageHeight);
  return {
    scale,
    dx: (boxWidth - imageWidth * scale) / 2,
    dy: (boxHeight - imageHeight * scale) / 2,
  };
}

export type Fit = ReturnType<typeof fitContain>;

const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max);

/** Điểm chạm trên màn hình → tọa độ ảnh gốc, kẹp trong khung ảnh. */
export function toImagePoint(p: Point, fit: Fit, imageWidth: number, imageHeight: number): Point {
  return {
    x: clamp((p.x - fit.dx) / fit.scale, imageWidth),
    y: clamp((p.y - fit.dy) / fit.scale, imageHeight),
  };
}

/** Ô chữ nhật từ hai góc đối diện, kéo theo hướng nào cũng ra chiều rộng/cao dương. */
export function normalizeRect(a: Point, b: Point) {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };
}
