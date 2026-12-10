import { Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { Avatar } from '@/features/auth/components/avatar';
import type { UserPublic } from '@/types/api';

import type { RunCommand } from './item-report-card';

/** Một tài khoản đang bị khóa, kèm nút mở khóa. */
export function LockedUserRow({
  user,
  busy,
  run,
}: {
  user: UserPublic;
  busy: boolean;
  run: RunCommand;
}) {
  return (
    <Card>
      <View className="flex-row items-center gap-3">
        <Avatar name={user.displayName} url={user.avatarUrl} />
        <View className="flex-1 gap-0.5">
          <Text
            numberOfLines={1}
            className="text-label font-semibold text-stone-900 dark:text-stone-100"
          >
            {user.displayName}
          </Text>
          <Text className="text-caption text-stone-500 dark:text-stone-400">
            Uy tín {user.reputation}
          </Text>
        </View>
        <Button
          title="Mở khóa"
          variant="secondary"
          disabled={busy}
          onPress={() =>
            run(`Mở khóa ${user.displayName}?`, 'Người này đăng nhập và dùng app lại được ngay.', {
              kind: 'unlock',
              userId: user.id,
            })
          }
        />
      </View>
    </Card>
  );
}
