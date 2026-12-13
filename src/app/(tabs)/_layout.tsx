import { Tabs } from 'expo-router';
import { Text, type ColorValue } from 'react-native';

import { Icon, type IconName, useThemeColors } from '@/components/ui';
import { useNotifications } from '@/features/notifications/hooks/use-notifications';
import { t } from '@/i18n';

function TabIcon({
  name,
  color,
  focused,
}: {
  name: IconName;
  color: ColorValue;
  focused: boolean;
}) {
  return (
    <Icon
      name={name}
      size={22}
      color={typeof color === 'string' ? color : undefined}
      strokeWidth={focused ? 2.25 : 1.75}
    />
  );
}

const tabIcon = (name: IconName) =>
  function TabBarIcon(props: { color: ColorValue; focused: boolean }) {
    return <TabIcon name={name} {...props} />;
  };

/** Nhãn mặc định cắt "..." khi máy dùng cỡ chữ lớn; ở đây chữ chỉ phóng tới 1,2 lần và tự co cho vừa 6 tab. */
function TabLabel({ color, children }: { color: ColorValue; children: string }) {
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.8}
      maxFontSizeMultiplier={1.2}
      style={{ color, fontSize: 11, fontWeight: '600' }}
    >
      {children}
    </Text>
  );
}

export default function TabsLayout() {
  const theme = useThemeColors();
  const unread = useNotifications().data?.pages[0]?.unreadCount ?? 0;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.found,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
        tabBarLabel: TabLabel,
        tabBarItemStyle: { paddingHorizontal: 0 },
        tabBarBadgeStyle: { backgroundColor: theme.lost, color: theme.onSolid },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('Khám phá'), tabBarIcon: tabIcon('map') }} />
      <Tabs.Screen
        name="search"
        options={{ title: t('Tìm kiếm'), tabBarIcon: tabIcon('search') }}
      />
      <Tabs.Screen
        name="post"
        options={{ title: t('Đăng tin'), tabBarIcon: tabIcon('plus-square') }}
      />
      <Tabs.Screen name="chats" options={{ title: t('Chat'), tabBarIcon: tabIcon('message') }} />
      <Tabs.Screen
        name="inbox"
        options={{
          title: t('Thông báo'),
          tabBarIcon: tabIcon('inbox'),
          tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined,
        }}
      />
      <Tabs.Screen name="profile" options={{ title: t('Hồ sơ'), tabBarIcon: tabIcon('user') }} />
    </Tabs>
  );
}
