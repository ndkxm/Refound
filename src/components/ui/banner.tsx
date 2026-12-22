import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Dải trạng thái trên cùng của app, ví dụ "Mất kết nối mạng". Chiếm chỗ thật nên đẩy nội dung xuống, không che đầu
 * màn; nơi đặt nó phải bỏ khoảng chừa trên (`insets.top`) của phần bên dưới vì dải này đã chừa rồi.
 */
export function Banner({ message }: { message: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="flex-row items-center justify-center gap-2 bg-warn-100 px-4 pb-1.5 dark:bg-warn-950"
      style={{ paddingTop: insets.top + 4 }}
    >
      <View className="h-2 w-2 rounded-full bg-warn-800 dark:bg-warn-100" />
      <Text className="shrink text-label font-medium text-warn-900 dark:text-warn-100">
        {message}
      </Text>
    </View>
  );
}
