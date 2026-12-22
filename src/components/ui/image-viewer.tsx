import { Modal, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initialWindowMetrics } from 'react-native-safe-area-context';

import { t } from '@/i18n';

import { IconButton } from './icon-button';
import { useThemeColors } from './theme';
import { ZoomableImage } from './zoomable-image';

/** Ảnh toàn màn hình, phóng to được; chạm một lần, nút ✕ hoặc nút Back để đóng. */
export function ImageViewer({ url, onClose }: { url: string | null; onClose: () => void }) {
  const theme = useThemeColors();
  return (
    <Modal visible={!!url} transparent animationType="fade" onRequestClose={onClose}>
      {/* Modal là cửa sổ riêng trên Android: cử chỉ cần root view của chính nó */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className="flex-1 bg-black">
          {url ? <ZoomableImage url={url} onTap={onClose} /> : null}
          {/* Không dùng useSafeAreaInsets: khi có dải thông báo thì top = 0, mà Modal vẫn nằm dưới thanh trạng thái */}
          <View
            className="absolute right-3"
            style={{ top: (initialWindowMetrics?.insets.top ?? 0) + 8 }}
          >
            <IconButton icon="x" label={t('Đóng ảnh')} color={theme.onOverlay} onPress={onClose} />
          </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}
