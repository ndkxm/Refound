import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Button, Screen, TextField } from '@/components/ui';
import { Avatar } from '@/features/auth/components/avatar';
import { useUpdateProfile } from '@/features/auth/hooks/use-auth';
import { profileSchema, type ProfileForm } from '@/features/auth/utils/profile-schema';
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
            <Text className="text-caption font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300">
              Bước cuối
            </Text>
            <Text
              accessibilityRole="header"
              className="text-display font-bold tracking-tight text-stone-900 dark:text-stone-50"
            >
              Mọi người sẽ gọi bạn là gì?
            </Text>
            <Text className="text-body text-stone-600 dark:text-stone-400">
              Tên này hiện khi bạn đăng tin hoặc nhắn với người nhặt được đồ. Đổi lại được trong hồ
              sơ.
            </Text>
          </View>

          <View className="flex-row items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <Avatar name={name} url={avatarUrl} />
            <View className="flex-1">
              <Text
                numberOfLines={1}
                className="text-body font-semibold text-stone-900 dark:text-stone-100"
              >
                {name?.trim() || 'Tên của bạn'}
              </Text>
              <Text className="text-label text-stone-500 dark:text-stone-400">
                Người khác sẽ thấy như thế này
              </Text>
            </View>
          </View>

          <Controller
            control={control}
            name="displayName"
            render={({ field, fieldState }) => (
              <TextField
                label="Tên hiển thị"
                hint="Từ 2 đến 40 ký tự"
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
            <Button title="Vào Refound" size="lg" loading={update.isPending} onPress={submit} />
          </View>
        </View>
      </KeyboardAwareScrollView>
    </Screen>
  );
}
