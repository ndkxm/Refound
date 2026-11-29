import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { Icon, type IconName, useThemeColors } from '@/components/ui';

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
      size={24}
      color={typeof color === 'string' ? color : undefined}
      strokeWidth={focused ? 2.25 : 1.75}
    />
  );
}

const tabIcon = (name: IconName) =>
  function TabBarIcon(props: { color: ColorValue; focused: boolean }) {
    return <TabIcon name={name} {...props} />;
  };

// Hộp thông báo (P1-04) sẽ thêm tab ở đây khi làm tới.
export default function TabsLayout() {
  const theme = useThemeColors();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.found,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Khám phá', tabBarIcon: tabIcon('map') }} />
      <Tabs.Screen name="search" options={{ title: 'Tìm kiếm', tabBarIcon: tabIcon('search') }} />
      <Tabs.Screen
        name="post"
        options={{ title: 'Đăng tin', tabBarIcon: tabIcon('plus-square') }}
      />
      <Tabs.Screen name="profile" options={{ title: 'Của tôi', tabBarIcon: tabIcon('user') }} />
    </Tabs>
  );
}
