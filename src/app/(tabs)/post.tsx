import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName, useThemeColors } from '@/components/ui';
import { hasContent, useDraftStore } from '@/stores/draft-store';
import type { ItemType } from '@/types/api';
import { cn } from '@/utils/cn';

const options: { type: ItemType; icon: IconName; title: string; body: string }[] = [
  {
    type: 'found',
    icon: 'package',
    title: 'Tôi nhặt được đồ',
    body: 'Chụp ảnh, ghi nơi nhặt và đặt một câu hỏi kín để chắc chắn trả đúng chủ.',
  },
  {
    type: 'lost',
    icon: 'help',
    title: 'Tôi bị mất đồ',
    body: 'Mô tả món đồ và khu vực có thể đã làm rơi. Refound sẽ báo khi có tin khớp.',
  },
];

/** Tab "Đăng tin": chọn loại tin trước khi mở form. */
export default function Post() {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const drafts = useDraftStore((s) => s.drafts);

  return (
    <ScrollView
      className="flex-1 bg-stone-50 dark:bg-stone-950"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingHorizontal: 20,
        paddingBottom: 24,
      }}
    >
      <Text
        accessibilityRole="header"
        className="text-display font-bold tracking-tight text-stone-900 dark:text-stone-50"
      >
        Bạn muốn đăng gì?
      </Text>
      <Text className="mt-2 text-body text-stone-600 dark:text-stone-400">
        Mất một phút. Tin đăng xong sẽ được đối chiếu với các tin ngược lại.
      </Text>

      <View className="mt-8 gap-3">
        {options.map((o) => {
          const draft = drafts[o.type];
          const resume = hasContent(draft);
          return (
            <Pressable
              key={o.type}
              accessibilityRole="button"
              accessibilityLabel={o.title}
              accessibilityHint={resume ? 'Tiếp tục bản nháp đang dở' : undefined}
              onPress={() => router.push({ pathname: '/items/new', params: { type: o.type } })}
              className="gap-4 rounded-3xl border border-stone-200 bg-white p-5 active:bg-stone-100 dark:border-stone-800 dark:bg-stone-900 dark:active:bg-stone-800"
            >
              <View className="flex-row items-center justify-between">
                <View
                  className={cn(
                    'h-12 w-12 items-center justify-center rounded-2xl',
                    o.type === 'found'
                      ? 'bg-brand-50 dark:bg-brand-950'
                      : 'bg-lost-50 dark:bg-lost-950',
                  )}
                >
                  <Icon
                    name={o.icon}
                    size={24}
                    color={o.type === 'found' ? theme.found : theme.lost}
                  />
                </View>
                <Icon name="chevron-right" size={22} color={theme.muted} />
              </View>
              <View className="gap-1">
                <Text className="text-title font-bold text-stone-900 dark:text-stone-50">
                  {o.title}
                </Text>
                <Text className="text-body text-stone-600 dark:text-stone-400">{o.body}</Text>
              </View>
              {resume ? (
                <View className="flex-row items-center gap-2 self-start rounded-full bg-stone-100 px-3 py-1.5 dark:bg-stone-800">
                  <View className="h-1.5 w-1.5 rounded-full bg-warn-800 dark:bg-warn-100" />
                  <Text className="text-caption font-medium text-stone-700 dark:text-stone-300">
                    Có bản nháp đang dở
                  </Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quét nhãn QR trên đồ nhặt được"
        onPress={() => router.push('/tags/scan')}
        className="mt-6 flex-row items-center gap-4 rounded-3xl border border-dashed border-stone-300 p-5 active:bg-stone-100 dark:border-stone-700 dark:active:bg-stone-900"
      >
        <Icon name="qr-code" size={24} color={theme.lost} />
        <View className="flex-1 gap-1">
          <Text className="text-body font-semibold text-stone-900 dark:text-stone-50">
            Đồ nhặt được có dán nhãn QR?
          </Text>
          <Text className="text-label text-stone-600 dark:text-stone-400">
            Quét nhãn để nhắn thẳng cho chủ, không cần đăng tin.
          </Text>
        </View>
        <Icon name="chevron-right" size={22} color={theme.muted} />
      </Pressable>
    </ScrollView>
  );
}
