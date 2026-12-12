import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Alert, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, Header, Icon, TextField, useThemeColors } from '@/components/ui';
import { type Msg, t } from '@/i18n';
import { ApiError, DUPLICATE_SUSPECTED } from '@/lib/api-error';
import { useDraftStore, type Draft } from '@/stores/draft-store';
import type { ItemType } from '@/types/api';

import { prepareUpload } from '../api/prepare-upload';
import { useCreateItem } from '../hooks/use-items';
import { toWire } from '../utils/cover-strokes';
import { formatDistance } from '../utils/format-distance';
import {
  ID_ANSWER,
  ID_QUESTION,
  isWalletOrBag,
  itemFormSchema,
  RADIUS_OPTIONS,
  suffixLabel,
  toCreatePayload,
  type ItemFormValues,
} from '../utils/item-form-schema';
import { presetTime, TIME_PRESETS } from '../utils/time-presets';
import { CategoryPicker } from './category-picker';
import { CoverSection, type Covers } from './cover-section';
import { LocationField } from './location-field';
import { PhotoPicker } from './photo-picker';

type Field = keyof Draft;

const fieldName: Partial<Record<Field, Msg>> = {
  photos: 'Ảnh',
  category: 'Loại đồ',
  description: 'Mô tả',
  happenedAt: 'Thời điểm',
  location: 'Vị trí',
  radiusM: 'Bán kính',
  question: 'Câu hỏi xác minh',
  answer: 'Đáp án',
  coverConfirmed: 'Xác nhận che ảnh',
  idName: 'Họ tên trên thẻ',
  idSuffix: '4 ký tự cuối',
};

/** Tên trường lỗi của server → ô trong form (`full[1]`, `thumb`, `covers` là phần ảnh). */
function toField(serverField: string): Field | null {
  if (/^(full|thumb|cover)/.test(serverField) || serverField === 'publicImages') return 'photos';
  if (serverField === 'identity.fullName') return 'idName';
  if (serverField.startsWith('identity')) return 'idSuffix';
  return serverField in fieldName ? (serverField as Field) : null;
}

const copy = {
  found: {
    title: 'Đăng đồ nhặt được',
    when: 'Bạn nhặt được lúc nào?',
    where: 'Bạn nhặt được ở đâu?',
    whereHint: 'Người khác chỉ thấy khu vực gần đúng (khoảng 100 m) để bảo vệ bạn.',
    describe: 'Màu sắc, nhãn hiệu, đặc điểm dễ nhận ra. Đừng ghi chi tiết dùng để xác minh.',
  },
  lost: {
    title: 'Đăng đồ bị mất',
    when: 'Bạn mất đồ khoảng lúc nào?',
    where: 'Bạn nghĩ đã làm rơi ở đâu?',
    whereHint: 'Chọn điểm giữa khu vực, rồi chọn bán kính bạn đã đi qua.',
    describe: 'Màu sắc, nhãn hiệu, bên trong có gì. Càng rõ thì gợi ý khớp càng đúng.',
  },
} as const;

/** Form đăng tin (FR-ITEM-01, 02). Nhập tới đâu lưu nháp tới đó; gửi xong thì xóa nháp và mở tin vừa đăng. */
export function ItemForm({ type }: { type: ItemType }) {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const create = useCreateItem();
  const [phase, setPhase] = useState<'idle' | 'images' | 'sending'>('idle');
  const [topError, setTopError] = useState<string | null>(null);
  // Bản che chỉ giữ trong bộ nhớ (byte JPEG), không vào nháp; thoát form là vẽ lại.
  const [covers, setCovers] = useState<Covers>({});
  const text = copy[type];

  const { control, getValues, setValue, setError, clearErrors, reset, formState } = useForm<Draft>({
    defaultValues: useDraftStore.getState().get(type),
  });
  const values = useWatch({ control }) as Draft;

  // Lưu nháp mỗi khi đổi một ô. Họ tên, số trên giấy tờ không lưu xuống máy; tick che ảnh đi theo bản che.
  useEffect(() => {
    useDraftStore
      .getState()
      .save(type, { ...values, idName: '', idSuffix: '', coverConfirmed: false });
  }, [type, values]);

  // Màn chọn vị trí ghi thẳng vào nháp; kéo về form khi quay lại.
  const picked = useDraftStore((s) => s.drafts[type]?.location ?? null);
  useEffect(() => {
    const current = getValues('location');
    if (picked && (picked.lat !== current?.lat || picked.lng !== current?.lng)) {
      setValue('location', picked);
      clearErrors('location');
    }
  }, [picked, getValues, setValue, clearErrors]);

  const busy = phase !== 'idle';
  const errorFields = (Object.keys(formState.errors) as Field[]).filter((f) => fieldName[f]);
  const photosLocked = type === 'lost' && values.sensitive;
  const showCovers = type === 'found' && values.sensitive && values.publicImages;

  /** `force`: người dùng đã xác nhận "Vẫn đăng" sau khi server nghi trùng (FR-MATCH-04). */
  const submit = async (force = false) => {
    setTopError(null);
    clearErrors();
    const form: ItemFormValues = { ...getValues(), type };
    const covered = form.photos.filter((p) => covers[p.uri]).length;
    const parsed = itemFormSchema(new Date(), covered).safeParse(form);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        setError(issue.path[0] as Field, { message: issue.message });
      }
      return;
    }

    setPhase('images');
    let images;
    try {
      images = await Promise.all(form.photos.map(prepareUpload));
    } catch {
      setPhase('idle');
      setTopError(t('Không xử lý được ảnh. Thử bỏ ảnh đó rồi chọn lại.'));
      return;
    }

    setPhase('sending');
    const data = toCreatePayload(form);
    if (showCovers) data.covers = form.photos.map((p) => toWire(covers[p.uri]));
    create.mutate(
      { data, images, force },
      {
        onSuccess: (item) => {
          useDraftStore.getState().clear(type);
          router.replace({ pathname: '/items/[id]', params: { id: item.id } });
        },
        onError: (e) => {
          setPhase('idle');
          if (e instanceof ApiError && e.code === DUPLICATE_SUSPECTED) {
            askDuplicate(e.existingItemId);
            return;
          }
          const mapped = e instanceof ApiError ? (e.errors ?? []) : [];
          for (const err of mapped) {
            const f = toField(err.field);
            if (f) setError(f, { message: err.message });
          }
          if (mapped.length === 0) setTopError(e.message);
        },
      },
    );
  };

  const askDuplicate = (existingId: string | undefined) =>
    Alert.alert(
      t('Bạn đã đăng tin tương tự'),
      t(
        'Bạn có một tin cùng loại với ảnh gần giống, hoặc cùng danh mục, gần chỗ và gần lúc này. Vẫn đăng tin mới?',
      ),
      [
        { text: t('Hủy'), style: 'cancel' },
        ...(existingId
          ? [
              {
                text: t('Xem tin cũ'),
                onPress: () => router.push({ pathname: '/items/[id]', params: { id: existingId } }),
              },
            ]
          : []),
        { text: t('Vẫn đăng'), onPress: () => void submit(true) },
      ],
    );

  const startOver = () =>
    Alert.alert(t('Bắt đầu lại?'), t('Mọi thứ bạn đã nhập trong tin này sẽ bị xóa.'), [
      { text: t('Giữ lại'), style: 'cancel' },
      {
        text: t('Xóa nháp'),
        style: 'destructive',
        onPress: () => {
          useDraftStore.getState().clear(type);
          reset(useDraftStore.getState().get(type));
        },
      },
    ]);

  const photos = (
    <Section
      title={type === 'found' ? t('Ảnh đồ vật') : t('Ảnh (không bắt buộc)')}
      hint={
        photosLocked
          ? t('Tin mất giấy tờ, thẻ không kèm ảnh để tránh lộ thông tin cá nhân.')
          : type === 'found'
            ? t('Ít nhất 1 ảnh, tối đa 4. Che bớt chi tiết riêng tư nếu có.')
            : t('Ảnh cũ của món đồ (nếu có) giúp đối chiếu chính xác hơn.')
      }
    >
      {type === 'found' && isWalletOrBag(values.category) ? (
        <Text className="text-caption text-warn-900 dark:text-warn-100">
          {t('Không chụp giấy tờ bên trong ví, balo: ảnh của tin này ai cũng xem được.')}
        </Text>
      ) : null}
      <Controller
        control={control}
        name="photos"
        render={({ field, fieldState }) => (
          <PhotoPicker
            photos={field.value}
            onChange={field.onChange}
            disabled={photosLocked}
            error={fieldState.error?.message}
          />
        )}
      />
    </Section>
  );

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      <Header title={t(text.title)} back="close" />
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View className="gap-8 px-5 pt-6">
          {type === 'found' ? photos : null}

          <Section title={t('Loại đồ')}>
            <Controller
              control={control}
              name="category"
              render={({ field, fieldState }) => (
                <CategoryPicker
                  value={field.value}
                  error={fieldState.error?.message}
                  onChange={(c) => {
                    field.onChange(c.code);
                    setValue('sensitive', c.sensitive);
                    if (type === 'lost' && c.sensitive) setValue('photos', []);
                    if (!c.sensitive) setValue('publicImages', false);
                    // 13.4: điền sẵn câu hỏi kín cho giấy tờ nếu người nhặt chưa gõ gì
                    if (type === 'found' && c.sensitive && !getValues('question').trim()) {
                      setValue('question', t(ID_QUESTION));
                      if (!getValues('answer').trim()) setValue('answer', t(ID_ANSWER));
                    }
                  }}
                />
              )}
            />
            {type === 'found' && values.sensitive ? (
              <CoverSection
                photos={values.photos}
                covers={covers}
                onCoversChange={(c) => {
                  setCovers(c);
                  clearErrors('photos');
                }}
                publicImages={values.publicImages}
                onPublicImagesChange={(on) => {
                  setValue('publicImages', on);
                  setValue('coverConfirmed', false);
                }}
                confirmed={values.coverConfirmed}
                onConfirmedChange={(on) => {
                  setValue('coverConfirmed', on);
                  clearErrors('coverConfirmed');
                }}
                confirmError={formState.errors.coverConfirmed?.message}
              />
            ) : null}
          </Section>

          {values.sensitive ? (
            <Section
              title={t('Thông tin trên thẻ (không bắt buộc)')}
              hint={t(
                'Không ai xem được, chỉ dùng để tìm đúng chủ. Người khác chỉ thấy chữ cái đầu của họ tên.',
              )}
            >
              <Controller
                control={control}
                name="idName"
                render={({ field, fieldState }) => (
                  <TextField
                    label={
                      values.category === 'bank_card' ? t('Tên in trên thẻ') : t('Họ tên trên thẻ')
                    }
                    placeholder={t('Ví dụ: Nguyễn Văn An')}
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
                    label={suffixLabel(values.category)}
                    hint={t('Chỉ nhập 4 ký tự cuối, không nhập cả số.')}
                    placeholder={t('Ví dụ: 1234')}
                    autoCapitalize="characters"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={fieldState.error?.message}
                    maxLength={40}
                  />
                )}
              />
            </Section>
          ) : null}

          <Controller
            control={control}
            name="description"
            render={({ field, fieldState }) => (
              <TextField
                testID="item-description"
                label={t('Mô tả')}
                hint={t(text.describe)}
                placeholder={
                  type === 'found'
                    ? t('Ví dụ: Ví da màu nâu, có móc khóa hình gấu')
                    : t('Ví dụ: Tai nghe trắng, hộp sạc có vết xước')
                }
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

          <Section title={t(text.when)}>
            <Controller
              control={control}
              name="timePreset"
              render={({ field }) => (
                <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
                  {TIME_PRESETS.map((p) => (
                    <Chip
                      key={p.key}
                      label={t(p.label)}
                      selected={field.value === p.key}
                      onPress={() => {
                        field.onChange(p.key);
                        setValue('happenedAt', presetTime(p.key));
                        clearErrors('happenedAt');
                      }}
                    />
                  ))}
                </View>
              )}
            />
            {formState.errors.happenedAt ? (
              <Text className="text-caption text-danger-700 dark:text-danger-300">
                {formState.errors.happenedAt.message}
              </Text>
            ) : null}
          </Section>

          <Section title={t(text.where)} hint={t(text.whereHint)}>
            <Controller
              control={control}
              name="location"
              render={({ field, fieldState }) => (
                <LocationField
                  type={type}
                  value={field.value}
                  radiusM={values.radiusM}
                  error={fieldState.error?.message}
                  onPick={() => router.push({ pathname: '/items/location', params: { type } })}
                />
              )}
            />
            {type === 'lost' ? (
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
            ) : null}
          </Section>

          {type === 'found' ? (
            <View className="gap-4 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <View className="flex-row gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-full bg-brand-50 dark:bg-brand-950">
                  <Icon name="lock" size={18} color={theme.found} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-body font-semibold text-stone-900 dark:text-stone-100">
                    {t('Câu hỏi xác minh chủ nhân')}
                  </Text>
                  <Text className="text-label text-stone-500 dark:text-stone-400">
                    {t('Hỏi điều chỉ chủ thật mới biết. Câu hỏi và đáp án không hiện công khai.')}
                  </Text>
                </View>
              </View>
              <Controller
                control={control}
                name="question"
                render={({ field, fieldState }) => (
                  <TextField
                    label={t('Câu hỏi')}
                    placeholder={t('Ví dụ: Trong ví có những thẻ gì?')}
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
                    placeholder={t('Ví dụ: Thẻ sinh viên và thẻ xe buýt')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={fieldState.error?.message}
                    maxLength={200}
                  />
                )}
              />
            </View>
          ) : (
            photos
          )}

          <Button
            title={t('Bắt đầu lại')}
            variant="ghost"
            onPress={startOver}
            disabled={busy}
            className="self-center"
          />
        </View>
      </KeyboardAwareScrollView>

      <View
        className="gap-2 border-t border-stone-200 bg-stone-50 px-5 pt-3 dark:border-stone-800 dark:bg-stone-950"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        {topError ? (
          <Text
            accessibilityRole="alert"
            className="text-center text-label text-danger-700 dark:text-danger-300"
          >
            {topError}
          </Text>
        ) : errorFields.length > 0 ? (
          <Text
            accessibilityRole="alert"
            className="text-center text-label text-danger-700 dark:text-danger-300"
          >
            {t('Kiểm tra lại: {0}', errorFields.map((f) => t(fieldName[f]!)).join(', '))}
          </Text>
        ) : null}
        <Button
          title={
            phase === 'images'
              ? t('Đang xử lý ảnh…')
              : phase === 'sending'
                ? t('Đang đăng…')
                : t('Đăng tin')
          }
          size="lg"
          loading={busy}
          onPress={() => void submit()}
        />
      </View>
    </View>
  );
}

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-3">
      <View className="gap-1">
        <Text
          accessibilityRole="header"
          className="text-body font-semibold text-stone-900 dark:text-stone-100"
        >
          {title}
        </Text>
        {hint ? (
          <Text className="text-label text-stone-500 dark:text-stone-400">{hint}</Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}
