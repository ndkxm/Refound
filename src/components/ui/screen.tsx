import { ActivityIndicator, Text, View } from 'react-native';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { cn } from '@/utils/cn';

import { Button } from './button';
import { Icon, type IconName } from './icon';
import { useThemeColors } from './theme';

type Props = {
  children?: React.ReactNode;
  /** Ưu tiên: loading → error → empty → children. */
  loading?: boolean;
  /** Lỗi của query; hiện `error.message` (ApiError đã mang câu tiếng Việt). */
  error?: Error | null;
  onRetry?: () => void;
  empty?: boolean;
  emptyTitle?: string;
  emptyHint?: string;
  emptyIcon?: IconName;
  /** Nút gợi ý khi rỗng, ví dụ "Đăng tin". */
  emptyAction?: React.ReactNode;
  /** Màn trong tab hoặc có header riêng thì bỏ cạnh tương ứng. */
  edges?: Edge[];
  className?: string;
};

export function Screen({
  children,
  loading,
  error,
  onRetry,
  empty,
  emptyTitle = 'Chưa có gì ở đây',
  emptyHint,
  emptyIcon = 'inbox',
  emptyAction,
  edges = ['top', 'bottom', 'left', 'right'],
  className,
}: Props) {
  const insets = useSafeAreaInsets();

  let body: React.ReactNode = children;
  if (loading) body = <LoadingState />;
  else if (error) body = <ErrorState message={error.message} onRetry={onRetry} />;
  else if (empty)
    body = <EmptyState title={emptyTitle} hint={emptyHint} icon={emptyIcon} action={emptyAction} />;

  // View + insets thay vì SafeAreaView: className chỉ tự chạy trên component lõi của React Native.
  const pad = (edge: Edge, value: number) => (edges.includes(edge) ? value : 0);
  return (
    <View
      className={cn('flex-1 bg-stone-50 dark:bg-stone-950', className)}
      style={{
        paddingTop: pad('top', insets.top),
        paddingBottom: pad('bottom', insets.bottom),
        paddingLeft: pad('left', insets.left),
        paddingRight: pad('right', insets.right),
      }}
    >
      {body}
    </View>
  );
}

export function LoadingState() {
  const theme = useThemeColors();
  return (
    <Centered>
      <ActivityIndicator size="large" color={theme.spinner} />
      <Text className="text-label text-stone-500 dark:text-stone-400">Đang tải…</Text>
    </Centered>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const theme = useThemeColors();
  return (
    <Centered>
      <Badge>
        <Icon name="alert" size={28} color={theme.danger} />
      </Badge>
      <View className="items-center gap-1">
        <Text className="text-title font-semibold text-stone-900 dark:text-stone-100">
          Chưa tải được
        </Text>
        <Text
          accessibilityRole="alert"
          className="max-w-[300px] text-center text-body text-stone-500 dark:text-stone-400"
        >
          {message || 'Đã có lỗi xảy ra.'}
        </Text>
      </View>
      {onRetry ? <Button title="Thử lại" variant="secondary" onPress={onRetry} /> : null}
    </Centered>
  );
}

export function EmptyState({
  title,
  hint,
  icon = 'inbox',
  action,
}: {
  title: string;
  hint?: string;
  icon?: IconName;
  action?: React.ReactNode;
}) {
  const theme = useThemeColors();
  return (
    <Centered>
      <Badge>
        <Icon name={icon} size={28} color={theme.muted} />
      </Badge>
      <View className="items-center gap-1">
        <Text className="text-center text-title font-semibold text-stone-900 dark:text-stone-100">
          {title}
        </Text>
        {hint ? (
          <Text className="max-w-[300px] text-center text-body text-stone-500 dark:text-stone-400">
            {hint}
          </Text>
        ) : null}
      </View>
      {action}
    </Centered>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <View className="h-16 w-16 items-center justify-center rounded-full bg-stone-200/70 dark:bg-stone-800">
      {children}
    </View>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <View className="flex-1 items-center justify-center gap-5 px-8 py-10">{children}</View>;
}
