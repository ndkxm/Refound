import { Text, View } from 'react-native';

import type { Me } from '@/types/api';

import { Avatar } from './avatar';

/** Thẻ đầu tab "Hồ sơ": ảnh, tên, điểm uy tín và cách có thêm điểm. */
export function ProfileCard({ user }: { user: Me | null }) {
  return (
    <View className="gap-5 rounded-3xl bg-brand-700 p-5 dark:bg-brand-800">
      <View className="flex-row items-center gap-4">
        <Avatar name={user?.displayName} url={user?.avatarUrl} size="lg" />
        <Text accessibilityRole="header" className="flex-1 text-title font-bold text-white">
          {user?.displayName}
        </Text>
      </View>
      <View
        accessible
        className="flex-row items-center gap-4 rounded-2xl bg-brand-800 px-4 py-3 dark:bg-brand-950"
      >
        <View className="flex-1 gap-0.5">
          <Text className="text-body font-semibold text-white">Điểm uy tín</Text>
          <Text className="text-label text-brand-100">
            Thêm 10 điểm mỗi lần bạn trả đồ bằng mã QR
          </Text>
        </View>
        <Text className="text-display font-bold text-white">{user?.reputation ?? 0}</Text>
      </View>
    </View>
  );
}
