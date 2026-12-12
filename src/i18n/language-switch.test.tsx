import { act, fireEvent } from '@testing-library/react-native';
import { Stack, Tabs } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { useLanguageStore } from '@/stores/language-store';

import { t } from '.';

// Cùng cách dựng với `src/app/_layout.tsx`: Stack có màn bảo vệ, gắn lại theo `key={language}`.
function Root() {
  const language = useLanguageStore((s) => s.language);
  return (
    <Stack key={language}>
      <Stack.Protected guard>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
    </Stack>
  );
}

function TabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: t('Khám phá') }} />
      <Tabs.Screen name="profile" options={{ title: t('Hồ sơ') }} />
    </Tabs>
  );
}

test('đổi ngôn ngữ ở Hồ sơ thì chữ đổi ngay và vẫn ở Hồ sơ', async () => {
  await renderRouter({
    _layout: Root,
    '(tabs)/_layout': TabsLayout,
    '(tabs)/index': () => <Text>home</Text>,
    '(tabs)/profile': () => <Text>{t('Giao diện')}</Text>,
  });
  const settle = () => act(async () => jest.advanceTimersByTime(500)); // renderRouter dùng đồng hồ giả
  await fireEvent.press(screen.getAllByText('Hồ sơ')[0]);
  await settle();
  expect(screen.getByText('Giao diện')).toBeTruthy();

  await act(async () => useLanguageStore.getState().setLanguage('en'));
  await settle();

  expect(screen).toHavePathname('/profile');
  expect(screen.getByText('Appearance')).toBeTruthy();
  expect(screen.queryByText('Giao diện')).toBeNull();
  expect(screen.getAllByText('Explore').length).toBeGreaterThan(0);
}, 60_000);
