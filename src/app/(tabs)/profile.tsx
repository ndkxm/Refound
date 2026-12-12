import { router } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Button,
  EmptyState,
  ErrorState,
  Icon,
  type IconName,
  LoadingState,
  SectionLabel,
  Segmented,
  useThemeColors,
} from '@/components/ui';
import { ProfileCard } from '@/features/auth/components/profile-card';
import { signOut, useDeleteAccount } from '@/features/auth/hooks/use-auth';
import { ItemRow } from '@/features/items/components/item-row';
import { useMyItems } from '@/features/items/hooks/use-items';
import { t } from '@/i18n';
import { useAuthStore } from '@/stores/auth-store';
import { type Language, useLanguageStore } from '@/stores/language-store';
import { type ThemeMode, useThemeStore } from '@/stores/theme-store';

const themeOptions = (): { value: ThemeMode; label: string }[] => [
  { value: 'system', label: t('Theo hệ thống') },
  { value: 'light', label: t('Sáng') },
  { value: 'dark', label: t('Tối') },
];

/** Tên ngôn ngữ viết bằng chính ngôn ngữ đó, để người không đọc được tiếng Việt vẫn tìm ra. */
const languageOptions: { value: Language; label: string }[] = [
  { value: 'vi', label: 'Tiếng Việt' },
  { value: 'en', label: 'English' },
];

/** Tab "Hồ sơ": thẻ hồ sơ, lối tắt, mọi tin mình đã đăng (mọi trạng thái), giao diện, trang thông tin, đăng xuất, xóa tài khoản. */
export default function Profile() {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const user = useAuthStore((s) => s.user);
  const mine = useMyItems();
  const deletion = useDeleteAccount();
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const themeMode = useThemeStore((s) => s.mode);
  const setThemeMode = useThemeStore((s) => s.setMode);

  // FR-AUTH-04: nói rõ cái gì mất và cái gì còn (van-de V16) trước khi xóa.
  const confirmDelete = () =>
    Alert.alert(
      t('Xóa tài khoản?'),
      t(
        'Mọi tin bạn đã đăng sẽ bị gỡ, tin nhắn bạn đã gửi bị xóa, tên bạn hiện với người khác thành "Người dùng đã xóa". Không hoàn tác được.\n\nBạn sẽ chọn lại tài khoản Google để xác nhận.',
      ),
      [
        { text: t('Hủy'), style: 'cancel' },
        {
          text: t('Xóa tài khoản'),
          style: 'destructive',
          onPress: () =>
            deletion.mutate(undefined, {
              onError: (e) => Alert.alert(t('Chưa xóa được tài khoản'), e.message),
            }),
        },
      ],
    );
  const items =
    mine.data?.pages.flatMap((p) =>
      p.items.map((i) => ({ ...i, thumbUrl: i.images[0]?.thumbUrl ?? null })),
    ) ?? [];

  const header = (
    <View className="gap-6 pb-2">
      <ProfileCard user={user} />
      <View className="border-t border-stone-300 dark:border-stone-700">
        <Shortcut
          icon="package"
          title={t('Yêu cầu nhận đồ')}
          onPress={() => router.push('/claims')}
        />
        <Shortcut
          icon="qr-code"
          title={t('Nhãn QR của tôi')}
          onPress={() => router.push('/tags')}
        />
        <Shortcut
          icon="sliders"
          title={t('Cài đặt thông báo')}
          onPress={() => router.push('/settings/notifications')}
        />
        {user?.role === 'admin' ? (
          <Shortcut icon="lock" title={t('Quản trị')} onPress={() => router.push('/admin')} />
        ) : null}
      </View>
      <SectionLabel>{t('Tin của tôi')}</SectionLabel>
    </View>
  );

  let body: React.ReactNode = null;
  if (mine.isPending) body = <LoadingState />;
  else if (mine.isError && !mine.data)
    body = <ErrorState message={mine.error.message} onRetry={() => void mine.refetch()} />;
  else
    body = (
      <EmptyState
        title={t('Bạn chưa đăng tin nào')}
        hint={t('Nhặt được hay làm mất đồ, đăng lên để Refound giúp tìm.')}
        icon="package"
        action={
          <Button
            title={t('Đăng tin đầu tiên')}
            variant="secondary"
            onPress={() => router.push('/post')}
          />
        }
      />
    );

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      <FlatList
        data={mine.isSuccess ? items : []}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <ItemRow item={item} showStatus />}
        ListHeaderComponent={header}
        ListEmptyComponent={<View className="flex-1">{body}</View>}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: 24,
          gap: 10,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={mine.isRefetching && !mine.isFetchingNextPage}
            onRefresh={() => void mine.refetch()}
            colors={[theme.spinner]}
          />
        }
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (mine.hasNextPage && !mine.isFetchingNextPage) void mine.fetchNextPage();
        }}
        ListFooterComponent={
          <View className="gap-4 pt-6">
            {mine.isFetchingNextPage ? <ActivityIndicator color={theme.spinner} /> : null}
            <SectionLabel>{t('Giao diện')}</SectionLabel>
            <Segmented
              label={t('Chế độ giao diện')}
              options={themeOptions()}
              value={themeMode}
              onChange={setThemeMode}
            />
            <SectionLabel>{t('Ngôn ngữ')}</SectionLabel>
            <Segmented
              label={t('Ngôn ngữ')}
              options={languageOptions}
              value={language}
              onChange={setLanguage}
            />
            <View>
              <SectionLabel>{t('Thông tin')}</SectionLabel>
              <Shortcut
                icon="help"
                title={t('Về Refound')}
                onPress={() => router.push('/legal/about')}
              />
              <Shortcut
                icon="lock"
                title={t('Quyền riêng tư')}
                onPress={() => router.push('/legal/privacy')}
              />
              <Shortcut
                icon="list"
                title={t('Điều khoản sử dụng')}
                onPress={() => router.push('/legal/terms')}
              />
            </View>
            <SectionLabel>{t('Tài khoản')}</SectionLabel>
            <Button
              title={t('Đăng xuất')}
              variant="secondary"
              icon={<Icon name="log-out" size={20} />}
              disabled={deletion.isPending}
              onPress={() => void signOut()}
            />
            <View className="gap-1">
              <Button
                title={deletion.isPending ? t('Đang xóa tài khoản…') : t('Xóa tài khoản')}
                variant="ghost-danger"
                icon={<Icon name="trash" size={20} color={theme.danger} />}
                loading={deletion.isPending}
                onPress={confirmDelete}
              />
              <Text className="text-center text-caption text-stone-500 dark:text-stone-400">
                {t('Gỡ mọi tin bạn đã đăng và không hoàn tác được.')}
              </Text>
            </View>
          </View>
        }
      />
    </View>
  );
}

function Shortcut(props: { icon: IconName; title: string; onPress: () => void }) {
  const theme = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={props.onPress}
      accessibilityLabel={props.title}
      className="min-h-touch flex-row items-center gap-3 border-b border-stone-300 py-3 active:bg-stone-100 dark:border-stone-700 dark:active:bg-stone-800"
    >
      <Icon name={props.icon} color={theme.found} />
      <Text className="flex-1 text-body font-medium text-stone-900 dark:text-stone-100">
        {props.title}
      </Text>
      <Icon name="chevron-right" size={18} color={theme.muted} />
    </Pressable>
  );
}
