import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { initialWindowMetrics } from 'react-native-safe-area-context';

import { Button, Icon, Segmented, useThemeColors } from '@/components/ui';
import { t } from '@/i18n';

import type { CoverMark } from '../utils/cover-strokes';
import type { Photo } from '../utils/item-form-schema';
import { CoverEditor } from './cover-editor';
import { CoveredImage } from './covered-image';

/** Nét che theo `uri` của ảnh gốc: bỏ hoặc thêm ảnh không làm lệch cặp ảnh – nét che. */
export type Covers = Record<string, CoverMark[]>;

type Mode = 'hide' | 'show';
const MODES = (): { value: Mode; label: string }[] => [
  { value: 'hide', label: t('Ẩn ảnh (khuyên dùng)') },
  { value: 'show', label: t('Hiện ảnh đã che') },
];

type Props = {
  photos: Photo[];
  covers: Covers;
  onCoversChange: (covers: Covers) => void;
  publicImages: boolean;
  onPublicImagesChange: (on: boolean) => void;
  confirmed: boolean;
  onConfirmedChange: (on: boolean) => void;
  confirmError?: string;
};

/**
 * Tin nhặt được giấy tờ (13.2): ẩn ảnh, hoặc hiện bản đã vẽ che. Chọn hiện thì mỗi ảnh phải vẽ che,
 * xem lại bản mọi người sẽ thấy, rồi tick xác nhận.
 */
export function CoverSection(props: Props) {
  const { photos, covers, publicImages, confirmed } = props;
  const theme = useThemeColors();
  const [editing, setEditing] = useState<Photo | null>(null);

  return (
    <View className="gap-3">
      <Segmented
        label={t('Ai được xem ảnh')}
        options={MODES()}
        value={publicImages ? 'show' : 'hide'}
        onChange={(m) => props.onPublicImagesChange(m === 'show')}
      />
      {!publicImages ? (
        <Text className="text-caption text-stone-500 dark:text-stone-400">
          {t(
            'Ảnh giấy tờ, thẻ chỉ bạn xem được; người khác chỉ thấy mô tả và gợi ý họ tên đã che.',
          )}
        </Text>
      ) : (
        <>
          <View className="flex-row items-start gap-2 rounded-xl bg-warn-100 p-3 dark:bg-warn-950">
            <View className="mt-1.5 h-2 w-2 rounded-full bg-warn-800 dark:bg-warn-100" />
            <Text className="flex-1 text-label text-warn-900 dark:text-warn-100">
              {t(
                'Ảnh này ai cũng xem được. Tô kín họ tên, số thẻ, khuôn mặt, mã vạch trên từng ảnh.',
              )}
            </Text>
          </View>

          {photos.length === 0 ? (
            <Text className="text-caption text-stone-500 dark:text-stone-400">
              {t('Thêm ảnh ở trên rồi vẽ che từng ảnh.')}
            </Text>
          ) : (
            <View className="gap-4">
              <Text className="text-label font-medium text-stone-800 dark:text-stone-200">
                {t('Ảnh mọi người sẽ thấy')}
              </Text>
              {photos.map((p, i) => {
                const cover = covers[p.uri];
                return (
                  <View key={`${p.uri}-${i}`} className="gap-2">
                    {cover ? (
                      <CoveredImage
                        uri={p.uri}
                        marks={cover}
                        size={{ width: p.width || 4, height: p.height || 3 }}
                        accessibilityLabel={t('Bản đã che của ảnh {0}', i + 1)}
                        style={{
                          width: '100%',
                          aspectRatio: p.width && p.height ? p.width / p.height : 4 / 3,
                          borderRadius: 12,
                          overflow: 'hidden',
                          backgroundColor: theme.border,
                        }}
                      />
                    ) : (
                      <Text className="text-caption text-danger-700 dark:text-danger-300">
                        {t('Ảnh {0} chưa vẽ che.', i + 1)}
                      </Text>
                    )}
                    <Button
                      title={cover ? t('Vẽ lại ảnh {0}', i + 1) : t('Vẽ che ảnh {0}', i + 1)}
                      variant="secondary"
                      onPress={() => setEditing(p)}
                    />
                  </View>
                );
              })}
            </View>
          )}

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: confirmed }}
            onPress={() => props.onConfirmedChange(!confirmed)}
            className="flex-row items-center gap-3 py-1"
          >
            <View
              className={
                confirmed
                  ? 'h-6 w-6 items-center justify-center rounded-md bg-brand-700 dark:bg-brand-300'
                  : 'h-6 w-6 rounded-md border-2 border-stone-400 dark:border-stone-600'
              }
            >
              {confirmed ? <Icon name="check" size={16} color={theme.onSolid} /> : null}
            </View>
            <Text className="flex-1 text-label text-stone-800 dark:text-stone-200">
              {t('Tôi đã tô kín họ tên, số thẻ và khuôn mặt')}
            </Text>
          </Pressable>
          {props.confirmError ? (
            <Text className="text-caption text-danger-700 dark:text-danger-300">
              {props.confirmError}
            </Text>
          ) : null}
        </>
      )}

      <Modal
        visible={editing !== null}
        animationType="slide"
        onRequestClose={() => setEditing(null)}
      >
        {/* Không dùng useSafeAreaInsets: xem ImageViewer */}
        <View
          className="flex-1 bg-stone-950"
          style={{ paddingTop: initialWindowMetrics?.insets.top ?? 0 }}
        >
          {editing ? (
            <CoverEditor
              photo={editing}
              initial={covers[editing.uri]}
              onCancel={() => setEditing(null)}
              onDone={(cover) => {
                props.onCoversChange({ ...covers, [editing.uri]: cover });
                // vẽ lại thì phải nhìn lại và xác nhận lại
                props.onConfirmedChange(false);
                setEditing(null);
              }}
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}
