import { t } from '@/i18n';

export type ScoreTone = 'strong' | 'maybe' | 'weak';

/** Mức hiển thị, dùng chung cho tìm kiếm và "Món có thể khớp" (04 §4.2); không phải ngưỡng báo khớp của server. */
const STRONG = 0.65;
const MAYBE = 0.45;

/** Điểm khớp 0..1 → chữ người dùng đọc được, thay vì hiện số thập phân. */
export function scoreLabel(score: number): { text: string; tone: ScoreTone } {
  if (score >= STRONG) return { text: t('Rất giống'), tone: 'strong' };
  if (score >= MAYBE) return { text: t('Có thể'), tone: 'maybe' };
  return { text: t('Ít khả năng'), tone: 'weak' };
}
