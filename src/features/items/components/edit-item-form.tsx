import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, Header, TextField } from '@/components/ui';
import { ApiError } from '@/lib/api-error';
import type { ItemOwner, ItemSecret } from '@/types/api';

import { useEditItem } from '../hooks/use-items';
import { formatDistance } from '../utils/format-distance';
import {
  editFormSchema,
  RADIUS_OPTIONS,
  toEditPayload,
  type EditFormValues,
} from '../utils/item-form-schema';
import { CategoryPicker } from './category-picker';

type Field = keyof EditFormValues;
const fields: Field[] = ['category', 'description', 'radiusM', 'question', 'answer'];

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
  };
  const { control, getValues, setError, clearErrors, formState } = useForm<EditFormValues>({
    defaultValues: initial,
  });

  const save = () => {
    setTopError(null);
    clearErrors();
    const values = getValues();
    const parsed = editFormSchema(item.type).safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues)
        setError(issue.path[0] as Field, { message: issue.message });
      return;
    }
    const patch = toEditPayload(item.type, initial, values);
    if (Object.keys(patch).length === 0) {
      router.back();
      return;
    }
    edit.mutate(patch, {
      onSuccess: () => router.back(),
      onError: (e) => {
        const mapped =
          e instanceof ApiError ? e.errors.filter((x) => fields.includes(x.field as Field)) : [];
        for (const err of mapped) setError(err.field as Field, { message: err.message });
        if (mapped.length === 0) setTopError(e.message);
      },
    });
  };

  const hasErrors = fields.some((f) => formState.errors[f]);

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      <Header title="Sửa tin" back="close" />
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
              Loại đồ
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
                Tin mất giấy tờ, thẻ không được kèm ảnh. Tin này đã có ảnh nên không đổi sang loại
                này được.
              </Text>
            ) : null}
          </View>

          <Controller
            control={control}
            name="description"
            render={({ field, fieldState }) => (
              <TextField
                label="Mô tả"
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
                    Bán kính khu vực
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
                    label="Câu hỏi xác minh"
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
                    label="Đáp án (chỉ bạn thấy)"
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

          <Text className="text-caption text-stone-500 dark:text-stone-400">
            Ảnh, vị trí và thời điểm chưa sửa được. Nếu sai, hãy xóa tin rồi đăng lại.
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
            {topError ?? 'Kiểm tra lại các ô báo lỗi'}
          </Text>
        ) : null}
        <Button
          title={edit.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
          size="lg"
          loading={edit.isPending}
          onPress={save}
        />
      </View>
    </View>
  );
}
