import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Dải thông báo nổi ở đầu màn hình (không che thanh tab và nút chính), ví dụ "Máy chủ đang khởi động". */
export function Banner({ message }: { message: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      className="absolute inset-x-0 top-0 items-center px-4"
      style={{ paddingTop: insets.top + 8 }}
    >
      <View className="flex-row items-center gap-2 rounded-full bg-warn-100 px-4 py-2 shadow-md shadow-stone-900/20 dark:bg-warn-950">
        <View className="h-2 w-2 rounded-full bg-warn-800 dark:bg-warn-100" />
        <Text className="text-label font-medium text-warn-900 dark:text-warn-100">{message}</Text>
      </View>
    </View>
  );
}
