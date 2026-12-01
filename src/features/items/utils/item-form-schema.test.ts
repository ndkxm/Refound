import {
  editFormSchema,
  itemFormSchema,
  toCreatePayload,
  toEditPayload,
  type EditFormValues,
  type ItemFormValues,
} from './item-form-schema';

// Mốc: 29/11/2026 14:05 giờ Việt Nam.
const now = new Date(Date.UTC(2026, 10, 29, 7, 5, 0));
const photo = { uri: 'file:///a.jpg', width: 4000, height: 3000 };

const found: ItemFormValues = {
  type: 'found',
  photos: [photo],
  category: 'wallet',
  sensitive: false,
  description: '  Ví da nâu, có móc khóa  ',
  happenedAt: '2026-11-29T06:00:00.000Z',
  location: { lat: 10.8703, lng: 106.8031 },
  radiusM: null,
  question: 'Trong ví có thẻ gì?',
  answer: 'Thẻ sinh viên',
};

const lost: ItemFormValues = {
  ...found,
  type: 'lost',
  photos: [],
  radiusM: 300,
  question: '',
  answer: '',
};

const errorPaths = (values: ItemFormValues) => {
  const r = itemFormSchema(now).safeParse(values);
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
};

describe('itemFormSchema', () => {
  it('nhận tin nhặt được và tin mất hợp lệ', () => {
    expect(errorPaths(found)).toEqual([]);
    expect(errorPaths(lost)).toEqual([]);
  });

  it('tin nhặt được cần ít nhất 1 ảnh và câu hỏi 5–200, đáp án 1–200 ký tự', () => {
    expect(errorPaths({ ...found, photos: [] })).toEqual(['photos']);
    expect(errorPaths({ ...found, question: 'Gì?' })).toEqual(['question']);
    expect(errorPaths({ ...found, answer: '   ' })).toEqual(['answer']);
  });

  it('tối đa 4 ảnh', () => {
    expect(errorPaths({ ...found, photos: [photo, photo, photo, photo, photo] })).toEqual([
      'photos',
    ]);
  });

  it('tin mất: bán kính 50–2000 m; giấy tờ, thẻ không kèm ảnh', () => {
    expect(errorPaths({ ...lost, radiusM: 30 })).toEqual(['radiusM']);
    expect(errorPaths({ ...lost, radiusM: 2000 })).toEqual([]);
    expect(errorPaths({ ...lost, sensitive: true, photos: [photo] })).toEqual(['photos']);
    expect(errorPaths({ ...lost, sensitive: true })).toEqual([]);
  });

  it('mô tả 5–1000 ký tự sau khi bỏ khoảng trắng; đếm emoji là 1 ký tự như server', () => {
    expect(errorPaths({ ...found, description: '  Ví  ' })).toEqual(['description']);
    expect(errorPaths({ ...found, description: 'Ví 👛👛' })).toEqual([]);
    expect(errorPaths({ ...found, description: '👛'.repeat(1000) })).toEqual([]);
    expect(errorPaths({ ...found, description: '👛'.repeat(1001) })).toEqual(['description']);
  });

  it('thiếu danh mục, thiếu vị trí, thời điểm ở tương lai', () => {
    expect(errorPaths({ ...found, category: '' })).toEqual(['category']);
    expect(errorPaths({ ...found, location: null })).toEqual(['location']);
    expect(errorPaths({ ...found, happenedAt: '2026-11-29T08:30:00.000Z' })).toEqual([
      'happenedAt',
    ]);
  });
});

describe('toCreatePayload', () => {
  it('tin nhặt được: có câu hỏi kín, không có bán kính, giờ có +07:00, chữ đã bỏ khoảng trắng', () => {
    expect(toCreatePayload(found)).toEqual({
      type: 'found',
      category: 'wallet',
      description: 'Ví da nâu, có móc khóa',
      happenedAt: '2026-11-29T13:00:00+07:00',
      location: { lat: 10.8703, lng: 106.8031 },
      question: 'Trong ví có thẻ gì?',
      answer: 'Thẻ sinh viên',
    });
  });

  it('tin mất: có bán kính, không gửi câu hỏi kín (BR-13)', () => {
    expect(toCreatePayload(lost)).toEqual({
      type: 'lost',
      category: 'wallet',
      description: 'Ví da nâu, có móc khóa',
      happenedAt: '2026-11-29T13:00:00+07:00',
      location: { lat: 10.8703, lng: 106.8031 },
      radiusM: 300,
    });
  });
});

describe('editFormSchema', () => {
  const ok: EditFormValues = {
    category: 'wallet',
    description: 'Ví da nâu',
    radiusM: 300,
    question: 'Trong ví có thẻ gì?',
    answer: 'Thẻ sinh viên',
  };
  const paths = (type: 'found' | 'lost', v: EditFormValues) => {
    const r = editFormSchema(type).safeParse(v);
    return r.success ? [] : r.error.issues.map((i) => i.path[0]);
  };

  it('nhận tin hợp lệ', () => {
    expect(paths('found', ok)).toEqual([]);
    expect(paths('lost', { ...ok, question: '', answer: '' })).toEqual([]);
  });

  it('tin nhặt được phải giữ câu hỏi và đáp án, tin mất không xét hai ô này', () => {
    expect(paths('found', { ...ok, question: 'Gì?', answer: ' ' })).toEqual(['question', 'answer']);
    expect(paths('lost', { ...ok, question: '', answer: '' })).toEqual([]);
  });

  it('tin mất cần bán kính 50–2000 m, tin nhặt được thì không', () => {
    expect(paths('lost', { ...ok, radiusM: null })).toEqual(['radiusM']);
    expect(paths('found', { ...ok, radiusM: null })).toEqual([]);
  });
});

describe('toEditPayload', () => {
  const before: EditFormValues = {
    category: 'wallet',
    description: 'Ví da nâu',
    radiusM: 300,
    question: 'Trong ví có thẻ gì?',
    answer: 'Thẻ sinh viên',
  };

  it('không đổi gì thì gửi rỗng, kể cả khi chỉ thêm khoảng trắng', () => {
    expect(toEditPayload('found', before, { ...before, description: ' Ví da nâu ' })).toEqual({});
  });

  it('chỉ gửi ô đã đổi, đã bỏ khoảng trắng', () => {
    expect(toEditPayload('found', before, { ...before, answer: ' Thẻ xe ' })).toEqual({
      answer: 'Thẻ xe',
    });
    expect(toEditPayload('lost', before, { ...before, radiusM: 500, category: 'phone' })).toEqual({
      category: 'phone',
      radiusM: 500,
    });
  });

  it('không gửi ô của loại tin khác', () => {
    expect(toEditPayload('lost', before, { ...before, question: 'Câu mới?' })).toEqual({});
    expect(toEditPayload('found', before, { ...before, radiusM: 1000 })).toEqual({});
  });
});
