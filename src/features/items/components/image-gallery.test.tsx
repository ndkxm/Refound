import { render, screen, userEvent } from '@testing-library/react-native';

import { ZoomableImage } from '@/components/ui/zoomable-image';

import { ImageGallery } from './image-gallery';

// Reanimated không chạy trong Jest; ở đây chỉ cần biết ảnh nào được mở.
jest.mock('@/components/ui/zoomable-image', () => ({ ZoomableImage: jest.fn(() => null) }));

const img = (id: string, position: number) => ({
  id,
  position,
  fullUrl: `https://x/${id}-full`,
  thumbUrl: `https://x/${id}`,
});

it('chạm ảnh thứ hai thì mở đúng ảnh đó toàn màn hình, bấm đóng thì tắt', async () => {
  const user = userEvent.setup();
  await render(<ImageGallery images={[img('a', 0), img('b', 1)]} type="found" sensitive={false} />);
  expect(ZoomableImage).not.toHaveBeenCalled();

  await user.press(screen.getByLabelText(/^Ảnh 2 trên 2/));
  expect(jest.mocked(ZoomableImage).mock.lastCall?.[0].url).toBe('https://x/b-full');

  await user.press(screen.getByLabelText('Đóng ảnh'));
  expect(screen.queryByLabelText('Đóng ảnh')).not.toBeOnTheScreen();
});
