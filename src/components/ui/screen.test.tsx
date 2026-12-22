import { onlineManager } from '@tanstack/react-query';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Screen } from './screen';

const content = <Text>Nội dung màn</Text>;

describe('Screen', () => {
  it('đang tải: hiện "Đang tải…", ẩn nội dung', async () => {
    await render(<Screen loading>{content}</Screen>);
    expect(screen.getByText('Đang tải…')).toBeOnTheScreen();
    expect(screen.queryByText('Nội dung màn')).not.toBeOnTheScreen();
  });

  it('đang tải mà mất mạng: báo không có mạng thay vì xoay, có mạng lại thì tải tiếp', async () => {
    await render(<Screen loading>{content}</Screen>);
    await act(async () => onlineManager.setOnline(false));
    expect(screen.getByText('Không có kết nối mạng')).toBeOnTheScreen();
    expect(screen.queryByText('Đang tải…')).not.toBeOnTheScreen();

    await act(async () => onlineManager.setOnline(true));
    expect(screen.getByText('Đang tải…')).toBeOnTheScreen();
  });

  it('lỗi: hiện câu lỗi, bấm "Thử lại" gọi onRetry', async () => {
    const onRetry = jest.fn();
    const user = userEvent.setup();
    await render(
      <Screen error={new Error('Không kết nối được máy chủ.')} onRetry={onRetry}>
        {content}
      </Screen>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Không kết nối được máy chủ.');
    await user.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Nội dung màn')).not.toBeOnTheScreen();
  });

  it('lỗi mà không có onRetry thì không có nút thử lại', async () => {
    await render(<Screen error={new Error('Hỏng')} />);
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeOnTheScreen();
  });

  it('rỗng: hiện tiêu đề, gợi ý và nút hành động', async () => {
    await render(
      <Screen
        empty
        emptyTitle="Chưa có tin nào"
        emptyHint="Hãy đăng tin đầu tiên."
        emptyAction={<Text>Đăng tin</Text>}
      >
        {content}
      </Screen>,
    );
    expect(screen.getByText('Chưa có tin nào')).toBeOnTheScreen();
    expect(screen.getByText('Hãy đăng tin đầu tiên.')).toBeOnTheScreen();
    expect(screen.getByText('Đăng tin')).toBeOnTheScreen();
    expect(screen.queryByText('Nội dung màn')).not.toBeOnTheScreen();
  });

  it('thứ tự ưu tiên: đang tải > lỗi > rỗng', async () => {
    await render(<Screen loading error={new Error('Hỏng')} empty emptyTitle="Rỗng" />);
    expect(screen.getByText('Đang tải…')).toBeOnTheScreen();
    expect(screen.queryByText('Hỏng')).not.toBeOnTheScreen();
    expect(screen.queryByText('Rỗng')).not.toBeOnTheScreen();
  });

  it('bình thường: hiện nội dung', async () => {
    await render(<Screen>{content}</Screen>);
    expect(screen.getByText('Nội dung màn')).toBeOnTheScreen();
  });
});
