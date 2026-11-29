import { Text, View } from 'react-native';

import { Button, Screen, Wordmark } from '@/components/ui';
import { GoogleLogo } from '@/features/auth/components/google-logo';
import { useGoogleLogin } from '@/features/auth/hooks/use-auth';

const steps = [
  { n: '01', title: 'Đăng đồ nhặt được hoặc bị mất', body: 'Kèm ảnh, nơi và lúc thấy đồ.' },
  {
    n: '02',
    title: 'Refound tự gợi ý món có thể khớp',
    body: 'So ảnh, mô tả, vị trí và thời gian.',
  },
  { n: '03', title: 'Xác minh rồi mới trao', body: 'Chủ nhân trả lời câu hỏi kín của người nhặt.' },
];

export default function Login() {
  const login = useGoogleLogin();

  return (
    <Screen className="px-6">
      <View className="pt-4">
        <Wordmark />
      </View>

      <View className="flex-1 justify-center gap-10">
        <View className="gap-3">
          <Text
            accessibilityRole="header"
            className="text-display font-bold tracking-tight text-stone-900 dark:text-stone-50"
          >
            Đồ rơi trong trường,{'\n'}
            <Text className="text-brand-700 dark:text-brand-300">tìm lại ở đây.</Text>
          </Text>
          <Text className="text-body text-stone-600 dark:text-stone-400">
            Nơi sinh viên báo đồ nhặt được và đồ thất lạc, để món đồ về đúng tay chủ.
          </Text>
        </View>

        <View className="border-t border-stone-200 dark:border-stone-800">
          {steps.map((s) => (
            <View
              key={s.n}
              accessible
              className="flex-row gap-4 border-b border-stone-200 py-4 dark:border-stone-800"
            >
              <Text className="w-7 text-label font-semibold text-brand-700 dark:text-brand-300">
                {s.n}
              </Text>
              <View className="flex-1 gap-0.5">
                <Text className="text-body font-semibold text-stone-900 dark:text-stone-100">
                  {s.title}
                </Text>
                <Text className="text-label text-stone-500 dark:text-stone-400">{s.body}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View className="gap-3 pb-4">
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
    </Screen>
  );
}
