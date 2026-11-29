import { initials } from './initials';

describe('initials', () => {
  it('lấy chữ đầu của từ đầu và từ cuối', () => {
    expect(initials('Nguyễn Văn An')).toBe('NA');
    expect(initials('lê thị ánh')).toBe('LÁ');
  });

  it('một từ thì một chữ, bỏ khoảng trắng thừa', () => {
    expect(initials('  Kiên  ')).toBe('K');
    expect(initials('Trần   Bình')).toBe('TB');
  });

  it('tên rỗng hiện dấu hỏi', () => {
    expect(initials('')).toBe('?');
    expect(initials('   ')).toBe('?');
    expect(initials(null)).toBe('?');
  });
});
