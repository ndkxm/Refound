import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, Header, TextField } from '@/components/ui';
import { t } from '@/i18n';
import { ApiError } from '@/lib/api-error';
import type { ItemOwner, ItemSecret } from '@/types/api';

import { useEditItem } from '../hooks/use-items';
import { formatDistance } from '../utils/format-distance';
import {
  editFormSchema,
  RADIUS_OPTIONS,
  suffixLabel,
  toEditPayload,
  type EditFormValues,
} from '../utils/item-form-schema';
import { CategoryPicker } from './category-picker';

type Field = keyof EditFormValues;
const fields: Field[] = [
  'category',
  'description',
  'radiusM',
  'question',
  'answer',
  'idName',
  'idSuffix',
];

/** Lỗi server `identity.*` → ô nhận diện. */
const toField = (f: string): string =>
  f === 'identity.fullName' ? 'idName' : f.startsWith('identity') ? 'idSuffix' : f;

/**
 * Sửa tin đang mở (FR-ITEM-05): loại đồ, mô tả, bán kính (tin mất), câu hỏi và đáp án (tin nhặt được).
 * shortcut: chưa sửa ảnh, vị trí, thời điểm (server chưa nhận ảnh, màn chọn vị trí đang gắn với bản nháp đăng tin);
 * cần thì xóa tin và đăng lại.
 */
export function EditItemForm({ item, secret }: { item: ItemOwner; secret: ItemSecret | null }) {
  const insets = useSafeAreaInsets();
  const edit = useEditItem(item.id);
  const [topError, setTopError] = useState<string | null>(null);
  const [sensitive, setSensitive] = useState(item.sensitive);

  const initial: EditFormValues = {
    category: item.category,
    description: item.description,
    radiusM: item.radiusM,
    question: secret?.question ?? '',
    answer: secret?.answer ?? '',
    idName: '',
    idSuffix: '',
    clearIdentity: false,
    publicImages: item.publicImages,
  };
  const { control, getValues, setValue, setError, clearErrors, formState } =
    useForm<EditFormValues>({ defaultValues: initial });
  const [clearIdentity, publicImages, category] = useWatch({
    control,
    name: ['clearIdentity', 'publicImages', 'category'],
  });

  const save = () => {
    setTopError(null);
    clearErrors();
    const values = getValues();
    const parsed = editFormSchema(item.type, sensitive).safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues)
        setError(issue.path[0] as Field, { message: issue.message });
      return;
    }
    const patch = toEditPayload(item.type, initial, values, sensitive);
    if (Object.keys(patch).length === 0) {
      router.back();
      return;
    }
    edit.mutate(patch, {
      onSuccess: () => router.back(),
      onError: (e) => {
        const mapped =
          e instanceof ApiError
            ? e.errors
                .map((x) => ({ ...x, field: toField(x.field) }))
                .filter((x) => fields.includes(x.field as Field))
            : [];
        for (const err of mapped) setError(err.field as Field, { message: err.message });
        if (mapped.length === 0) setTopError(e.message);
      },
    });
  };

  const hasErrors = fields.some((f) => formState.errors[f]);

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      <Header title={t('Sửa tin')} back="close" />
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View className="gap-8 px-5 pt-6">
          <View className="gap-3">
            <Text
              accessibilityRole="header"
              className="text-body font-semibold text-stone-900 dark:text-stone-100"
            >
              {t('Loại đồ')}
            </Text>
            <Controller
              control={control}
              name="category"
              render={({ field, fieldState }) => (
                <CategoryPicker
                  value={field.value}
                  error={fieldState.error?.message}
                  onChange={(c) => {
                    field.onChange(c.code);
                    setSensitive(c.sensitive);
                  }}
                />
              )}
            />
            {item.type === 'lost' && sensitive && item.images.length > 0 ? (
              <Text className="text-caption text-danger-700 dark:text-danger-300">
                {t(
                  'Tin mất giấy tờ, thẻ không được kèm ảnh. Tin này đã có ảnh nên không đổi sang loại này được.',
                )}
              </Text>
            ) : null}
          </View>

          <Controller
            control={control}
            name="description"
            render={({ field, fieldState }) => (
              <TextField
                label={t('Mô tả')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
                multiline
                maxLength={1000}
                showCount
              />
            )}
          />

          {item.type === 'lost' ? (
            <Controller
              control={control}
              name="radiusM"
              render={({ field, fieldState }) => (
                <View className="gap-2">
                  <Text className="text-label font-medium text-stone-800 dark:text-stone-200">
                    {t('Bán kính khu vực')}
                  </Text>
                  <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
                    {RADIUS_OPTIONS.map((r) => (
                      <Chip
                        key={r}
                        label={formatDistance(r)}
                        selected={field.value === r}
                        onPress={() => field.onChange(r)}
                      />
                    ))}
                  </View>
                  {fieldState.error ? (
                    <Text className="text-caption text-danger-700 dark:text-danger-300">
                      {fieldState.error.message}
                    </Text>
                  ) : null}
                </View>
              )}
            />
          ) : (
            <View className="gap-4">
              <Controller
                control={control}
                name="question"
                render={({ field, fieldState }) => (
                  <TextField
                    label={t('Câu hỏi xác minh')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={fieldState.error?.message}
                    maxLength={200}
                  />
                )}
              />
              <Controller
                control={control}
                name="answer"
                render={({ field, fieldState }) => (
                  <TextField
                    label={t('Đáp án (chỉ bạn thấy)')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={fieldState.error?.message}
                    maxLength={200}
                  />
                )}
              />
            </View>
          )}

          {sensitive ? (
            <View className="gap-3">
              <View className="gap-1">
                <Text
                  accessibilityRole="header"
                  className="text-body font-semibold text-stone-900 dark:text-stone-100"
                >
                  {t('Thông tin trên thẻ')}
                </Text>
                <Text className="text-label text-stone-500 dark:text-stone-400">
                  {clearIdentity
                    ? t('Sẽ xóa họ tên và 4 ký tự cuối khi lưu.')
                    : item.hasIdentity
                      ? t(
                          'Đã nhập trước đó (không hiện lại để giữ kín). Nhập lại cả hai ô để thay.',
                        )
                      : t('Không ai xem được, chỉ dùng để tìm đúng chủ.')}
                </Text>
              </View>
              {clearIdentity ? null : (
                <>
                  <Controller
                    control={control}
                    name="idName"
                    render={({ field, fieldState }) => (
                      <TextField
                        label={
                          category === 'bank_card' ? t('Tên in trên thẻ') : t('Họ tên trên thẻ')
                        }
                        autoCapitalize="words"
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        error={fieldState.error?.message}
                        maxLength={100}
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="idSuffix"
                    render={({ field, fieldState }) => (
                      <TextField
                        label={suffixLabel(category)}
                        autoCapitalize="characters"
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        error={fieldState.error?.message}
                        maxLength={40}
                      />
                    )}
                  />
                </>
              )}
              {item.hasIdentity ? (
                <Button
                  title={clearIdentity ? t('Giữ thông tin trên thẻ') : t('Xóa thông tin trên thẻ')}
                  variant="ghost"
                  onPress={() => setValue('clearIdentity', !clearIdentity)}
                />
              ) : null}
            </View>
          ) : null}

          {item.publicImages && sensitive ? (
            <View className="gap-2">
              <Text className="text-label text-stone-700 dark:text-stone-300">
                {publicImages
                  ? t('Mọi người đang xem được ảnh đã che của tin này.')
                  : t('Sẽ ẩn ảnh khi lưu. Sau đó không hiện lại được.')}
              </Text>
              <Button
                title={publicImages ? t('Ẩn ảnh với mọi người') : t('Vẫn hiện ảnh đã che')}
                variant="secondary"
                onPress={() => setValue('publicImages', !publicImages)}
              />
            </View>
          ) : null}

          <Text className="text-caption text-stone-500 dark:text-stone-400">
            {t('Ảnh, vị trí và thời điểm chưa sửa được. Nếu sai, hãy xóa tin rồi đăng lại.')}
          </Text>
        </View>
      </KeyboardAwareScrollView>

      <View
        className="gap-2 border-t border-stone-200 bg-stone-50 px-5 pt-3 dark:border-stone-800 dark:bg-stone-950"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        {topError || hasErrors ? (
          <Text
            accessibilityRole="alert"
            className="text-center text-label text-danger-700 dark:text-danger-300"
          >
            {topError ?? t('Kiểm tra lại các ô báo lỗi')}
          </Text>
        ) : null}
        <Button
          title={edit.isPending ? t('Đang lưu…') : t('Lưu thay đổi')}
          size="lg"
          loading={edit.isPending}
          onPress={save}
        />
      </View>
    </View>
  );
}
