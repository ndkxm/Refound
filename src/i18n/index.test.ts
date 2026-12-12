import { useLanguageStore } from '@/stores/language-store';

import { t, tr, trUserText } from '.';
import { en } from './en';
import { enServer } from './en-server';

beforeEach(() => useLanguageStore.setState({ language: 'en' }));

test('tiếng Việt giữ nguyên câu gốc, vẫn điền số', () => {
  useLanguageStore.setState({ language: 'vi' });
  expect(t('{0} phút trước', 5)).toBe('5 phút trước');
  expect(tr('Không tìm thấy tin.')).toBe('Không tìm thấy tin.');
});

test('tiếng Anh dịch và điền đúng chỗ', () => {
  expect(t('Đăng tin')).toBe('Post');
  expect(t('Đã quét {0} lần · gần nhất {1}', 3, 'Today, 10:00')).toBe(
    'Scans: 3 · latest Today, 10:00',
  );
});

test('câu của server có số thì khớp theo mẫu', () => {
  expect(tr('Cách khu vực mất 120 m')).toBe('120 m from where it was lost');
  expect(tr('Tên nhãn dài 1–40 ký tự')).toBe('Tag names must be 1–40 characters');
  expect(tr('Ảnh quá lớn (tối đa 1 MB).')).toBe('The photo is too large (1 MB max).');
});

test('câu chưa có bản dịch thì hiện nguyên tiếng Việt', () => {
  expect(tr('Câu server mới thêm')).toBe('Câu server mới thêm');
});

test('chữ người dùng viết không bị dịch, kể cả khi trùng một từ trong app', () => {
  expect(trUserText('Sáng')).toBe('Sáng');
  expect(trUserText('Ví')).toBe('Ví');
  expect(trUserText('Người dùng đã xóa')).toBe('Deleted user');
});

test('mọi bản dịch giữ đủ chỗ điền {0}, {1}…', () => {
  const slots = (s: string) => (s.match(/\{\d\}/g) ?? []).sort().join();
  const wrong = Object.entries({ ...enServer, ...en }).filter(
    ([vi, to]) => slots(vi) !== slots(to),
  );
  expect(wrong).toEqual([]);
});
