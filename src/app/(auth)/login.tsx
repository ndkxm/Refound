import { ScrollView, Text, View } from 'react-native';

import { Button, Screen, Wordmark } from '@/components/ui';
import { CampusMap } from '@/features/auth/components/campus-map';
import { GoogleLogo } from '@/features/auth/components/google-logo';
import { useGoogleLogin } from '@/features/auth/hooks/use-auth';

export default function Login() {
  const login = useGoogleLogin();

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 gap-6 px-6 pb-6 pt-4">
          <Wordmark />

          <View className="min-h-[120px] flex-1 overflow-hidden rounded-3xl">
            <CampusMap />
          </View>

          <View className="gap-3">
            <Text
              accessibilityRole="header"
              className="text-display font-bold tracking-tight text-stone-900 dark:text-stone-50"
            >
              Mất đồ ở trường?{'\n'}
              <Text className="text-brand-700 dark:text-brand-300">Tìm lại ở đây.</Text>
            </Text>
            <Text className="text-body text-stone-600 dark:text-stone-400">
              Đăng món đồ bị mất hoặc nhặt được. Refound gợi ý món có thể khớp và giúp xác minh chủ
              nhân trước khi trao.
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
              title={login.error ? 'Thử lại với Google' : 'Tiếp tục với Google'}
              variant="secondary"
              size="lg"
              icon={<GoogleLogo />}
              loading={login.isPending}
              onPress={() => login.mutate()}
            />
            <Text className="text-center text-caption text-stone-500 dark:text-stone-400">
              Refound chỉ lưu tên hiển thị của bạn, không lưu email.
            </Text>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
