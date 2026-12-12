import '../global.css';

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { Banner, useThemeColors } from '@/components/ui';
import { CACHE_MAX_AGE, queryClient, queryPersister, shouldPersist } from '@/lib/query-client';
import { useServerWarmup } from '@/lib/server-warmup';
import { useOnline } from '@/lib/use-online';
import { usePush } from '@/features/notifications/hooks/use-push';
import { t } from '@/i18n';
import { useLiveEvents } from '@/lib/ws-client';
import { useAuthStore } from '@/stores/auth-store';
import { useLanguageStore } from '@/stores/language-store';
// Nạp sớm để đọc lựa chọn Sáng/Tối đã lưu và áp dụng trước khi tắt splash.
import '@/stores/theme-store';

// Giữ splash tới khi đọc xong token, tránh nháy màn đăng nhập với người đã đăng nhập.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const status = useAuthStore((s) => s.status);
  const needsProfile = useAuthStore((s) => s.needsProfile);
  const { waking } = useServerWarmup();
  const online = useOnline();
  const token = useAuthStore((s) => (s.status === 'signedIn' ? s.token : null));
  useLiveEvents(token);
  const language = useLanguageStore((s) => s.language);
  const ready = useLanguageStore((s) => s.ready) && status !== 'loading';
  usePush(ready && status === 'signedIn' && !needsProfile);

  useEffect(() => {
    void useAuthStore.getState().hydrate();
  }, []);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  // Mọi đường đăng xuất (cả JWT hết hạn ở api-client) đều xóa cache, kể cả bản lưu trên máy:
  // người dùng sau trên cùng máy không thấy "tin của tôi" của người trước.
  useEffect(() => {
    if (status === 'signedOut') queryClient.clear();
  }, [status]);

  // Giữ splash đến khi biết phiên đăng nhập và ngôn ngữ, rồi mới gắn navigator với đúng nhóm màn.
  if (!ready) return null;

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: queryPersister,
        maxAge: CACHE_MAX_AGE,
        dehydrateOptions: { shouldDehydrateQuery: shouldPersist },
      }}
      // Đọc cache xong sau khi đã biết là chưa đăng nhập: effect ở trên chạy trước nên phải xóa lại ở đây.
      onSuccess={() => {
        if (useAuthStore.getState().status === 'signedOut') queryClient.clear();
      }}
    >
      <KeyboardProvider>
        {/* Đổi ngôn ngữ thì gắn lại mọi màn để chữ được dịch lại (`t` không phải hook, React Compiler giữ kết quả
            cũ). Trạng thái điều hướng nằm ở ngoài nên người dùng vẫn ở màn đang mở. */}
        <Screens
          key={language}
          signedIn={status === 'signedIn'}
          needsProfile={needsProfile}
          online={online}
          waking={waking}
        />
      </KeyboardProvider>
    </PersistQueryClientProvider>
  );
}

type ScreensProps = { signedIn: boolean; needsProfile: boolean; online: boolean; waking: boolean };

function Screens({ signedIn, needsProfile, online, waking }: ScreensProps) {
  const theme = useThemeColors();
  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Protected guard={signedIn && !needsProfile}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="items/[id]/index" />
          <Stack.Screen name="items/[id]/edit" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="items/[id]/matches" />
          <Stack.Screen name="items/[id]/report" />
          <Stack.Screen name="items/new" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="items/location" />
          <Stack.Screen name="items/[id]/claim" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="items/[id]/flag" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="admin/index" />
          <Stack.Screen name="claims/index" />
          <Stack.Screen name="claims/[id]/index" />
          <Stack.Screen name="claims/[id]/handover" />
          <Stack.Screen name="claims/[id]/chat" />
          <Stack.Screen name="settings/notifications" />
          <Stack.Screen name="tags/index" />
          <Stack.Screen name="tags/[id]" />
          <Stack.Screen name="tags/scan" />
          <Stack.Screen name="tags/scans/[id]" />
          <Stack.Screen name="tag/[code]" options={{ animation: 'slide_from_bottom' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && needsProfile}>
          <Stack.Screen name="(auth)/profile-setup" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)/login" />
        </Stack.Protected>
        {/* Xem được cả khi chưa đăng nhập. Để cuối: màn đầu tiên được phép là màn app mở lên. */}
        <Stack.Screen name="legal/[page]" />
      </Stack>
      {/* Hai banner cùng chỗ: mất mạng quan trọng hơn (server không thể thức khi không có mạng). */}
      {!online ? (
        <Banner message={t('Mất kết nối mạng, đang xem dữ liệu đã lưu')} />
      ) : waking ? (
        <Banner message={t('Máy chủ đang khởi động, có thể mất tới 1 phút…')} />
      ) : null}
      <StatusBar style="auto" />
    </>
  );
}
