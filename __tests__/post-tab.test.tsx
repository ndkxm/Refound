// Test màn nằm ngoài src/app: Expo Router coi mọi file trong src/app là một route.
import { render, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';

import Post from '@/app/(tabs)/post';
import { useDraftStore } from '@/stores/draft-store';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

beforeEach(() => {
  jest.mocked(router.push).mockClear();
  useDraftStore.setState({ drafts: {} });
});

describe('Tab "Đăng tin"', () => {
  it('bấm "Tôi nhặt được đồ" mở form tin nhặt được', async () => {
    const user = userEvent.setup();
    await render(<Post />);

    await user.press(screen.getByRole('button', { name: 'Tôi nhặt được đồ' }));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/items/new',
      params: { type: 'found' },
    });
  });

  it('bấm "Tôi bị mất đồ" mở form tin mất', async () => {
    const user = userEvent.setup();
    await render(<Post />);

    await user.press(screen.getByRole('button', { name: 'Tôi bị mất đồ' }));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/items/new', params: { type: 'lost' } });
  });

  it('chỉ loại tin có bản nháp mới hiện "Có bản nháp đang dở"', async () => {
    useDraftStore.getState().save('lost', { description: 'Ví da nâu' });
    await render(<Post />);

    expect(screen.getAllByText('Có bản nháp đang dở')).toHaveLength(1);
    expect(screen.getByHintText('Tiếp tục bản nháp đang dở')).toHaveAccessibleName('Tôi bị mất đồ');
  });
});
