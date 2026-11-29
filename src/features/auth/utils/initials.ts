/** Chữ cái đại diện cho ảnh đại diện: tên đầu + tên cuối ("Nguyễn Văn An" → "NA"), một từ thì một chữ. */
export function initials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = [...words[0]][0];
  const last = words.length > 1 ? [...words[words.length - 1]][0] : '';
  return (first + last).toLocaleUpperCase('vi');
}
