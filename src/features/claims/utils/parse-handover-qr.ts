const PATTERN =
  /^refound:handover:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):([A-Za-z0-9_-]{16,64})$/i;

/** Chuỗi trong QR bàn giao (06: `refound:handover:{claimId}:{code}`). */
export function handoverQr(claimId: string, code: string) {
  return `refound:handover:${claimId}:${code}`;
}

/** QR không phải của Refound hoặc hỏng → null, để màn quét báo "Mã không hợp lệ" thay vì gọi server. */
export function parseHandoverQr(text: string): { claimId: string; code: string } | null {
  const m = PATTERN.exec(text.trim());
  return m ? { claimId: m[1].toLowerCase(), code: m[2] } : null;
}
