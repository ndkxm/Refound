import { ActivityIndicator, Text, View } from 'react-native';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { useOnline } from '@/lib/use-online';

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
};

export function Screen({
  children,
  loading,
  error,
  onRetry,
  empty,
  emptyTitle = t('Chưa có gì ở đây'),
  emptyHint,
  emptyIcon = 'inbox',
  emptyAction,
  edges = ['top', 'bottom', 'left', 'right'],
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
      className="flex-1 bg-stone-50 dark:bg-stone-950"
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

/** Mất mạng thì query tạm dừng chứ không lỗi: báo rõ thay vì xoay mãi. Có mạng lại thì query tự chạy tiếp. */
export function LoadingState() {
  const theme = useThemeColors();
  const online = useOnline();
  if (!online)
    return (
      <EmptyState
        icon="wifi-off"
        title={t('Không có kết nối mạng')}
        hint={t('Bật Wi-Fi hoặc dữ liệu di động. Nội dung sẽ tự tải khi có mạng lại.')}
      />
    );
  return (
    <Centered>
      <ActivityIndicator size="large" color={theme.spinner} />
      <Text className="text-label text-stone-500 dark:text-stone-400">{t('Đang tải…')}</Text>
    </Centered>
  );
}

/** Như {@link LoadingState} nhưng cho một phần nhỏ trong màn. */
export function InlineLoading() {
  const theme = useThemeColors();
  const online = useOnline();
  if (!online)
    return (
      <Text className="text-label text-stone-500 dark:text-stone-400">
        {t('Không có mạng. Phần này sẽ tự tải khi có mạng lại.')}
      </Text>
    );
  return <ActivityIndicator style={{ alignSelf: 'flex-start' }} color={theme.spinner} />;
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
          {t('Chưa tải được')}
        </Text>
        <Text
          accessibilityRole="alert"
          className="max-w-[300px] text-center text-body text-stone-500 dark:text-stone-400"
        >
          {message || t('Đã có lỗi xảy ra.')}
        </Text>
      </View>
      {onRetry ? <Button title={t('Thử lại')} variant="secondary" onPress={onRetry} /> : null}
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
        <Text className="text-center font-serif text-title text-stone-900 dark:text-stone-100">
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
    <View className="h-14 w-14 items-center justify-center rounded-lg border border-stone-300 dark:border-stone-700">
      {children}
    </View>
  );
}

// grow chứ không flex-1: flex-1 đặt flexBasis 0, nằm trong ScrollView (tab Tìm kiếm) có lúc khung cao 0, nội dung
// căn giữa quanh khung đó nên tràn ngược lên đè phần trên. grow vẫn lấp đầy khi cha có chiều cao cố định.
function Centered({ children }: { children: React.ReactNode }) {
  return <View className="grow items-center justify-center gap-4 px-6 py-10">{children}</View>;
}
