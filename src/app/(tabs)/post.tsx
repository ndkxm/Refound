import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName, useThemeColors } from '@/components/ui';
import { type Msg, t } from '@/i18n';
import { hasContent, useDraftStore } from '@/stores/draft-store';
import type { ItemType } from '@/types/api';
import { cn } from '@/utils/cn';

const options: { type: ItemType; icon: IconName; title: Msg; body: Msg }[] = [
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
        className="font-serif text-display text-stone-900 dark:text-stone-50"
      >
        {t('Đăng tin')}
      </Text>
      <Text className="mt-2 text-body text-stone-600 dark:text-stone-400">
        {t('Chọn loại tin cho món đồ của bạn.')}
      </Text>

      <View className="mt-8 border-t border-stone-300 dark:border-stone-700">
        {options.map((o) => {
          const draft = drafts[o.type];
          const resume = hasContent(draft);
          return (
            <Pressable
              key={o.type}
              accessibilityRole="button"
              accessibilityLabel={t(o.title)}
              accessibilityHint={resume ? t('Tiếp tục bản nháp đang dở') : undefined}
              onPress={() => router.push({ pathname: '/items/new', params: { type: o.type } })}
              className="gap-2 border-b border-stone-300 py-5 active:bg-stone-100 dark:border-stone-700 dark:active:bg-stone-800"
            >
              <View className="flex-row items-start gap-4">
                <View
                  className={cn(
                    'h-12 w-12 items-center justify-center rounded-lg',
                    o.type === 'found'
                      ? 'bg-brand-100 dark:bg-brand-950'
                      : 'bg-lost-100 dark:bg-lost-950',
                  )}
                >
                  <Icon name={o.icon} color={o.type === 'found' ? theme.found : theme.lost} />
                </View>
                <View className="flex-1 gap-1">
                  <Text className="text-title font-semibold text-stone-900 dark:text-stone-50">
                    {t(o.title)}
                  </Text>
                  <Text className="text-label text-stone-600 dark:text-stone-400">{t(o.body)}</Text>
                </View>
                <Icon name="chevron-right" size={20} color={theme.muted} />
              </View>
              {resume ? (
                <View className="ml-16 flex-row items-center gap-2 self-start py-1">
                  <View className="h-1.5 w-1.5 rounded-full bg-warn-800 dark:bg-warn-100" />
                  <Text className="text-caption font-medium text-stone-700 dark:text-stone-300">
                    {t('Có bản nháp đang dở')}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Quét nhãn QR trên đồ nhặt được')}
        onPress={() => router.push('/tags/scan')}
        className="mt-8 flex-row items-center gap-3 rounded-lg bg-stone-100 p-4 active:bg-stone-200 dark:bg-stone-900 dark:active:bg-stone-800"
      >
        <Icon name="qr-code" size={24} color={theme.text} />
        <View className="flex-1 gap-1">
          <Text className="text-body font-semibold text-stone-900 dark:text-stone-50">
            {t('Đồ nhặt được có dán nhãn QR?')}
          </Text>
          <Text className="text-label text-stone-600 dark:text-stone-400">
            {t('Quét nhãn để nhắn thẳng cho chủ, không cần đăng tin.')}
          </Text>
        </View>
        <Icon name="chevron-right" size={22} color={theme.muted} />
      </Pressable>
    </ScrollView>
  );
}
