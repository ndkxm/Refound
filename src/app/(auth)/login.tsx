import { ScrollView, Text, View } from 'react-native';

import { Button, Screen, Wordmark } from '@/components/ui';
import { CampusMap } from '@/features/auth/components/campus-map';
import { GoogleLogo } from '@/features/auth/components/google-logo';
import { useGoogleLogin } from '@/features/auth/hooks/use-auth';
import { t } from '@/i18n';

export default function Login() {
  const login = useGoogleLogin();

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 gap-6 px-5 pb-6 pt-4">
          <Wordmark />

          <View className="max-h-[360px] min-h-[156px] flex-1 overflow-hidden rounded-lg border border-stone-300 dark:border-stone-700">
            <CampusMap />
          </View>

          <View className="gap-3">
            <Text
              accessibilityRole="header"
              className="font-serif text-display text-stone-900 dark:text-stone-50"
            >
              {t('Tìm lại đồ thất lạc')}
            </Text>
            <Text className="text-body text-stone-600 dark:text-stone-400">
              {t(
                'Xem tin trong trường hoặc đăng món đồ bạn nhặt được. Khi có tin khớp, hai bên xác minh trước khi trao lại đồ.',
              )}
            </Text>
          </View>

          <View className="gap-3">
            {login.error ? (
              <Text
                accessibilityRole="alert"
                className="text-center text-label text-danger-700 dark:text-danger-300"
              >
                {login.error.message}
              </Text>
            ) : null}
            <Button
              title={login.error ? t('Thử lại với Google') : t('Tiếp tục với Google')}
              variant="secondary"
              size="lg"
              icon={<GoogleLogo />}
              loading={login.isPending}
              onPress={() => login.mutate()}
            />
            <Text className="text-center text-caption text-stone-500 dark:text-stone-400">
              {t('Refound chỉ lưu tên hiển thị của bạn, không lưu email.')}
            </Text>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
