import Constants from 'expo-constants';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Header, SectionLabel } from '@/components/ui';
import { type Msg, t } from '@/i18n';
import { CONTACT_EMAIL, legal, LEGAL_DATE, type LegalPage } from '@/i18n/legal';
import { useLanguageStore } from '@/stores/language-store';

const titles: Record<LegalPage, Msg> = {
  about: 'Về Refound',
  privacy: 'Quyền riêng tư',
  terms: 'Điều khoản sử dụng',
};

/** Giới thiệu, quyền riêng tư, điều khoản. Mở được cả khi chưa đăng nhập. */
export default function LegalScreen() {
  const insets = useSafeAreaInsets();
  const language = useLanguageStore((s) => s.language);
  const param = useLocalSearchParams<{ page: string }>().page;
  const page: LegalPage = param === 'privacy' || param === 'terms' ? param : 'about';
  const doc = legal[page][language];

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      <Header
        title={t(titles[page])}
        // Phiên hết hạn lúc đang đọc thì màn phía dưới đã bị gỡ, không còn gì để quay lại.
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32, gap: 24 }}
      >
        <View className="gap-2">
          <Text className="text-caption text-stone-500 dark:text-stone-400">
            {page === 'about'
              ? t('Phiên bản {0}', Constants.expoConfig?.version ?? '?')
              : t('Có hiệu lực từ {0}', LEGAL_DATE)}
          </Text>
          <Paragraph>{doc.intro}</Paragraph>
        </View>
        {doc.sections.map((s) => (
          <View key={s.title} className="gap-2">
            <SectionLabel>{s.title}</SectionLabel>
            {s.body.map((block, i) =>
              typeof block === 'string' ? (
                <Paragraph key={i}>{block}</Paragraph>
              ) : (
                <View key={i} className="gap-2">
                  {block.map((line) => (
                    <View key={line} className="flex-row gap-2">
                      <Text
                        importantForAccessibility="no"
                        className="text-body text-stone-500 dark:text-stone-400"
                      >
                        •
                      </Text>
                      <View className="flex-1">
                        <Paragraph>{line}</Paragraph>
                      </View>
                    </View>
                  ))}
                </View>
              ),
            )}
          </View>
        ))}
        {CONTACT_EMAIL ? (
          <View className="gap-2">
            <SectionLabel>{t('Liên hệ')}</SectionLabel>
            <Button
              title={CONTACT_EMAIL}
              variant="secondary"
              onPress={() => void Linking.openURL(`mailto:${CONTACT_EMAIL}`)}
            />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Paragraph({ children }: { children: string }) {
  return (
    <Text selectable className="text-body text-stone-700 dark:text-stone-300">
      {children}
    </Text>
  );
}
