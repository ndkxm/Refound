// Test màn nằm ngoài src/app: Expo Router coi mọi file trong src/app là một route.
import { render, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';

import Chats from '@/app/(tabs)/chats';
import { useChats } from '@/features/claims/hooks/use-chat';
import type { ChatSummary } from '@/types/api';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/features/claims/hooks/use-chat', () => ({ useChats: jest.fn() }));

const claim: ChatSummary = {
  kind: 'claim',
  id: 'c1',
  title: 'Minh Anh',
  lastType: 'text',
  lastBody: 'Mai gặp',
  lastMine: false,
  lastAt: new Date().toISOString(),
  unread: true,
};
const scan: ChatSummary = { ...claim, kind: 'scan', id: '42', title: null, unread: false };

const show = (state: object) =>
  jest.mocked(useChats).mockReturnValue({
    isPending: false,
    isRefetching: false,
    error: null,
    refetch: jest.fn(),
    ...state,
  } as unknown as ReturnType<typeof useChats>);

describe('Tab "Chat"', () => {
  it('chạm một dòng mở đúng loại chat', async () => {
    show({ data: [claim, scan] });
    const user = userEvent.setup();
    await render(<Chats />);

    await user.press(screen.getByRole('button', { name: /^Chưa đọc\. Minh Anh\. Mai gặp/ }));
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/claims/[id]/chat',
      params: { id: 'c1' },
    });

    await user.press(screen.getByRole('button', { name: /^Trò chuyện về nhãn QR\./ }));
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/tags/scans/[id]',
      params: { id: '42' },
    });
  });

  it('chưa có cuộc nào thì nói khi nào sẽ có', async () => {
    show({ data: [] });
    await render(<Chats />);
    expect(screen.getByText('Chưa có cuộc trò chuyện nào')).toBeTruthy();
  });
});
