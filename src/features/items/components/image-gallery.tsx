import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { ImageViewer } from '@/components/ui/image-viewer';
import { t } from '@/i18n';
import type { ItemImage, ItemType } from '@/types/api';
import { cn } from '@/utils/cn';

import { ItemThumb } from './item-thumb';

type Props = { images: ItemImage[]; type: ItemType; sensitive: boolean };

/**
 * Ảnh tin, vuốt ngang qua từng ảnh (khung 4:3 nên ảnh có thể bị cắt; chạm để xem trọn ảnh toàn màn hình), chấm báo
 * đang ở ảnh mấy. Không có ảnh thì ô màu theo loại.
 */
export function ImageGallery({ images, type, sensitive }: Props) {
  const { width } = useWindowDimensions();
  const height = Math.round((width * 3) / 4);
  const [page, setPage] = useState(0);
  const [viewing, setViewing] = useState<string | null>(null);
  const shown = images.filter((i) => i.fullUrl ?? i.thumbUrl);

  if (shown.length === 0) {
    return (
      <View style={{ height: Math.round(height * 0.62) }} className="items-center justify-center">
        <ItemThumb url={null} type={type} sensitive={sensitive} size={96} />
      </View>
    );
  }

  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {shown.map((img, i) => (
          <Pressable
            key={img.id}
            accessibilityRole="imagebutton"
            accessibilityLabel={t(
              'Ảnh {0} trên {1}, chạm để xem toàn màn hình',
              i + 1,
              shown.length,
            )}
            onPress={() => setViewing(img.fullUrl ?? img.thumbUrl)}
          >
            <Image
              source={{ uri: img.fullUrl ?? img.thumbUrl ?? undefined }}
              placeholder={img.thumbUrl ? { uri: img.thumbUrl } : undefined}
              contentFit="cover"
              transition={200}
              style={{ width, height }}
            />
          </Pressable>
        ))}
      </ScrollView>
      {shown.length > 1 ? (
        <View
          accessibilityElementsHidden
          className="absolute inset-x-0 bottom-3 flex-row justify-center gap-1.5"
        >
          {shown.map((img, i) => (
            <View
              key={img.id}
              className={cn('h-1.5 rounded-full bg-white', i === page ? 'w-5' : 'w-1.5 opacity-60')}
            />
          ))}
        </View>
      ) : null}

      <ImageViewer url={viewing} onClose={() => setViewing(null)} />
    </View>
  );
}
