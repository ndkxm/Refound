import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Button, Screen, TextField } from '@/components/ui';
import { Avatar } from '@/features/auth/components/avatar';
import { useUpdateProfile } from '@/features/auth/hooks/use-auth';
import { profileSchema, type ProfileForm } from '@/features/auth/utils/profile-schema';
import { t } from '@/i18n';
import { useAuthStore } from '@/stores/auth-store';

/** Lần đầu đăng nhập (`isNew`): đặt tên hiển thị, gợi ý sẵn tên Google do server điền (ADR-05). */
export default function ProfileSetup() {
  const suggested = useAuthStore((s) => s.user?.displayName ?? '');
  const avatarUrl = useAuthStore((s) => s.user?.avatarUrl);
  const update = useUpdateProfile();
  const { control, handleSubmit } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName: suggested },
  });
  const name = useWatch({ control, name: 'displayName' });

  const submit = () =>
    void handleSubmit((form) =>
      update.mutate(form, { onSuccess: () => useAuthStore.getState().profileDone() }),
    )();

  return (
    <Screen>
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View className="flex-1 gap-8 px-6 pb-6 pt-10">
          <View className="gap-2">
            <Text
              accessibilityRole="header"
              className="font-serif text-display text-stone-900 dark:text-stone-50"
            >
              {t('Tên của bạn')}
            </Text>
            <Text className="text-body text-stone-600 dark:text-stone-400">
              {t(
                'Tên này hiện khi bạn đăng tin hoặc nhắn với người nhặt được đồ. Đổi lại được trong hồ sơ.',
              )}
            </Text>
          </View>

          <View className="flex-row items-center gap-4 border-y border-stone-300 py-4 dark:border-stone-700">
            <Avatar name={name} url={avatarUrl} />
            <View className="flex-1">
              <Text
                numberOfLines={1}
                className="text-body font-semibold text-stone-900 dark:text-stone-100"
              >
                {name?.trim() || t('Tên của bạn')}
              </Text>
              <Text className="text-label text-stone-500 dark:text-stone-400">
                {t('Người khác sẽ thấy như thế này')}
              </Text>
            </View>
          </View>

          <Controller
            control={control}
            name="displayName"
            render={({ field, fieldState }) => (
              <TextField
                label={t('Tên hiển thị')}
                hint={t('Từ 2 đến 40 ký tự')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
                autoFocus
                autoComplete="name"
                textContentType="name"
                maxLength={40}
                returnKeyType="done"
                onSubmitEditing={submit}
              />
            )}
          />

          <View className="mt-auto gap-3">
            {update.error ? (
              <Text
                accessibilityRole="alert"
                className="text-center text-label text-danger-700 dark:text-danger-300"
              >
                {update.error.message}
              </Text>
            ) : null}
            <Button
              title={t('Vào Refound')}
              size="lg"
              loading={update.isPending}
              onPress={submit}
            />
          </View>
        </View>
      </KeyboardAwareScrollView>
    </Screen>
  );
}
