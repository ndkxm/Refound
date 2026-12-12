import { act, fireEvent } from '@testing-library/react-native';
import { router, Stack } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import LegalScreen from '@/app/legal/[page]';
import { useAuthStore } from '@/stores/auth-store';
import { useLanguageStore } from '@/stores/language-store';

import { legal, type LegalDoc } from './legal';

test('bản tiếng Anh có đủ mục, đủ đoạn và đủ gạch đầu dòng như bản tiếng Việt', () => {
  const shape = (doc: LegalDoc) =>
    doc.sections.map((s) => s.body.map((b) => (typeof b === 'string' ? 'đoạn' : b.length)));
  for (const doc of Object.values(legal)) expect(shape(doc.en)).toEqual(shape(doc.vi));
});

// Cùng cách dựng với `src/app/_layout.tsx`: trang thông tin nằm ngoài các nhóm bảo vệ.
function Root() {
  const signedIn = useAuthStore((s) => s.status === 'signedIn');
  return (
    <Stack>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)/index" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)/login" />
      </Stack.Protected>
      <Stack.Screen name="legal/[page]" />
    </Stack>
  );
}

const settle = () => act(async () => jest.advanceTimersByTime(500)); // renderRouter dùng đồng hồ giả
const start = async (initialUrl: string) => {
  await renderRouter(
    {
      _layout: Root,
      '(tabs)/index': () => <Text>home</Text>,
      '(auth)/login': () => <Text>login</Text>,
      'legal/[page]': LegalScreen,
    },
    { initialUrl },
  );
  await settle();
};

test('chưa đăng nhập: mở app vào màn đăng nhập, đọc được điều khoản rồi quay lại', async () => {
  useAuthStore.setState({ status: 'signedOut' });
  useLanguageStore.setState({ language: 'en' });
  await start('/');
  expect(screen.getByText('login')).toBeTruthy();

  await act(async () => router.push('/legal/terms'));
  await settle();
  expect(screen.getByText('Effective 12/12/2026')).toBeTruthy();

  await fireEvent.press(screen.getByLabelText('Go back'));
  await settle();
  expect(screen).toHavePathname('/login');
}, 60_000);

test('phiên hết hạn lúc đang đọc: quay lại thì về màn đăng nhập', async () => {
  useAuthStore.setState({ status: 'signedIn' });
  useLanguageStore.setState({ language: 'vi' });
  await start('/');
  await act(async () => router.push('/legal/privacy'));
  await settle();
  await act(async () => useAuthStore.setState({ status: 'signedOut' }));
  await settle();

  await fireEvent.press(screen.getByLabelText('Quay lại'));
  await settle();
  expect(screen.getByText('login')).toBeTruthy();
}, 60_000);
