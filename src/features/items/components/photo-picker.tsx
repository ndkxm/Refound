import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Pressable, Text, useWindowDimensions, View } from 'react-native';

import { Icon, useThemeColors } from '@/components/ui';
import { t } from '@/i18n';
import { cn } from '@/utils/cn';

import { MAX_PHOTOS, type Photo } from '../utils/item-form-schema';

type Props = {
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
  disabled?: boolean;
  error?: string;
  /** Số ảnh tối đa: mặc định 4 cho tin đăng, màn tìm kiếm dùng 1. */
  max?: number;
};

const GAP = 8;

/** Tối đa 4 ảnh: chụp hoặc chọn từ thư viện, chạm × để bỏ. Ảnh đầu tiên là ảnh đại diện của tin. */
export function PhotoPicker({ photos, onChange, disabled, error, max = MAX_PHOTOS }: Props) {
  const theme = useThemeColors();
  const { width } = useWindowDimensions();
  // 4 ô một hàng trong lề 20 mỗi bên.
  const tile = Math.floor((width - 40 - GAP * 3) / 4);
  const room = max - photos.length;

  const add = (assets: ImagePicker.ImagePickerAsset[]) =>
    onChange(
      [...photos, ...assets.map((a) => ({ uri: a.uri, width: a.width, height: a.height }))].slice(
        0,
        max,
      ),
    );

  const fromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('Chưa có quyền dùng camera'),
        t('Bật quyền camera cho Refound trong Cài đặt để chụp ảnh.'),
      );
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
    if (!res.canceled) add(res.assets);
  };

  const fromLibrary = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: room,
      quality: 1,
    });
    if (!res.canceled) add(res.assets);
  };

  const choose = () =>
    Alert.alert(t('Thêm ảnh'), undefined, [
      { text: t('Chụp ảnh'), onPress: () => void fromCamera() },
      { text: t('Chọn từ thư viện'), onPress: () => void fromLibrary() },
      { text: t('Hủy'), style: 'cancel' },
    ]);

  if (photos.length === 0) {
    return (
      <View className="gap-2">
        <View className="flex-row gap-2">
          <AddTile
            icon="camera"
            label={t('Chụp ảnh')}
            onPress={() => void fromCamera()}
            disabled={disabled}
            error={!!error}
          />
          <AddTile
            icon="image"
            label={t('Thư viện')}
            onPress={() => void fromLibrary()}
            disabled={disabled}
            error={!!error}
          />
        </View>
        {error ? <ErrorText text={error} /> : null}
      </View>
    );
  }

  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap" style={{ gap: GAP }}>
        {photos.map((p, i) => (
          <View key={`${p.uri}-${i}`} style={{ width: tile, height: tile }}>
            <Image
              source={{ uri: p.uri }}
              contentFit="cover"
              accessibilityLabel={i === 0 ? t('Ảnh đại diện') : t('Ảnh {0}', i + 1)}
              style={{ width: tile, height: tile, borderRadius: 12, backgroundColor: theme.border }}
            />
            {i === 0 && max > 1 ? (
              <View className="absolute bottom-1 left-1 rounded-md bg-stone-900/70 px-1.5 py-0.5">
                <Text className="text-caption font-medium text-white">{t('Ảnh chính')}</Text>
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('Bỏ ảnh {0}', i + 1)}
              hitSlop={10}
              onPress={() => onChange(photos.filter((_, j) => j !== i))}
              className="absolute right-1 top-1 h-7 w-7 items-center justify-center rounded-full bg-stone-900/70"
            >
              <Icon name="x" size={16} color={theme.onOverlay} strokeWidth={2.5} />
            </Pressable>
          </View>
        ))}
        {room > 0 && !disabled ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Thêm ảnh')}
            onPress={choose}
            style={{ width: tile, height: tile }}
            className="items-center justify-center rounded-xl border border-dashed border-stone-400 active:bg-stone-100 dark:border-stone-600 dark:active:bg-stone-800"
          >
            <Icon name="plus" size={24} color={theme.muted} />
          </Pressable>
        ) : null}
      </View>
      {error ? <ErrorText text={error} /> : null}
    </View>
  );
}

function AddTile({
  icon,
  label,
  onPress,
  disabled,
  error,
}: {
  icon: 'camera' | 'image';
  label: string;
  onPress: () => void;
  disabled?: boolean;
  error?: boolean;
}) {
  const theme = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      className={cn(
        'min-h-touch flex-1 flex-row flex-wrap items-center justify-center gap-2 rounded-lg border bg-white px-2 py-3 active:bg-stone-100 dark:bg-stone-900 dark:active:bg-stone-800',
        error
          ? 'border-danger-700 dark:border-danger-300'
          : 'border-stone-400 dark:border-stone-600',
        disabled && 'opacity-40',
      )}
    >
      <Icon name={icon} size={20} color={theme.text} strokeWidth={1.75} />
      <Text className="text-label font-medium text-stone-800 dark:text-stone-200">{label}</Text>
    </Pressable>
  );
}

function ErrorText({ text }: { text: string }) {
  return (
    <Text
      accessibilityLiveRegion="polite"
      className="text-caption text-danger-700 dark:text-danger-300"
    >
      {text}
    </Text>
  );
}
