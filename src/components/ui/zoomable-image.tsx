import { Image } from 'expo-image';
import { View } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { t } from '@/i18n';
import { clampOffset, containSize, zoomOffset } from '@/utils/zoom';

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;

/**
 * Ảnh phóng to được: chụm hai ngón (giữ trong 1–4×) phóng đúng chỗ ngón tay, kéo bằng một ngón khi đang phóng, chạm đúp để
 * phóng vào chỗ chạm hoặc thu về, chạm một lần gọi `onTap`. Buông tay thì ảnh bật về sao cho mép ảnh (không phải
 * nền đen quanh ảnh) không trượt vào trong khung.
 * Cần nằm trong `GestureHandlerRootView`.
 */
export function ZoomableImage({ url, onTap }: { url: string; onTap: () => void }) {
  // Kích thước khung đo bằng onLayout; cử chỉ gắn vào khung (không transform) nên tọa độ ngón tay không lệch.
  const w = useSharedValue(0);
  const h = useSharedValue(0);
  // Kích thước gốc của ảnh, có khi tải xong.
  const imageW = useSharedValue(0);
  const imageH = useSharedValue(0);
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  // Trạng thái lúc cử chỉ bắt đầu.
  const startScale = useSharedValue(1);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const originX = useSharedValue(0);
  const originY = useSharedValue(0);

  /** Độ dịch `tx`, `ty` ép sao cho ảnh phóng `s` lần không trượt quá mép khung. */
  const bound = (tx: number, ty: number, s: number) => {
    'worklet';
    const shown = containSize(imageW.value, imageH.value, w.value, h.value);
    return {
      x: clampOffset(tx, s, shown.width, w.value),
      y: clampOffset(ty, s, shown.height, h.value),
    };
  };

  /** Đưa về tỉ lệ `s` (giới hạn 1–4×) với độ dịch `tx`, `ty`, ép vào trong khung. */
  const settle = (s: number, tx: number, ty: number) => {
    'worklet';
    const target = Math.min(Math.max(s, 1), MAX_SCALE);
    const to = bound(tx, ty, target);
    scale.value = withTiming(target);
    x.value = withTiming(to.x);
    y.value = withTiming(to.y);
  };

  const begin = (focalX: number, focalY: number) => {
    'worklet';
    startScale.value = scale.value;
    startX.value = x.value;
    startY.value = y.value;
    originX.value = focalX - w.value / 2;
    originY.value = focalY - h.value / 2;
  };

  const pinch = usePinchGesture({
    onActivate: (e) => {
      'worklet';
      begin(e.focalX, e.focalY);
    },
    onUpdate: (e) => {
      'worklet';
      // Hai ngón vừa chụm vừa di thì ảnh vừa phóng vừa đi theo, nhưng không trượt quá mép khung.
      // Tỉ lệ giữ trong 1–4× ngay lúc chụm; k là mức phóng thêm thật so với lúc bắt đầu.
      const s = Math.min(Math.max(startScale.value * e.scale, 1), MAX_SCALE);
      const k = s / startScale.value;
      const to = bound(
        zoomOffset(e.focalX - w.value / 2, originX.value, startX.value, k),
        zoomOffset(e.focalY - h.value / 2, originY.value, startY.value, k),
        s,
      );
      scale.value = s;
      x.value = to.x;
      y.value = to.y;
    },
    onDeactivate: () => {
      'worklet';
      settle(scale.value, x.value, y.value);
    },
  });

  const pan = usePanGesture({
    maxPointers: 1, // hai ngón do cử chỉ chụm lo
    onUpdate: (e) => {
      'worklet';
      if (scale.value <= 1) return; // chưa phóng thì không kéo
      // Cộng dồn từng bước rồi ép vào khung: kéo quá mép rồi kéo ngược thì ảnh đi ngay, không phải kéo bù.
      const to = bound(x.value + e.changeX, y.value + e.changeY, scale.value);
      x.value = to.x;
      y.value = to.y;
    },
    onDeactivate: () => {
      'worklet';
      settle(scale.value, x.value, y.value);
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      if (scale.value > 1) {
        settle(1, 0, 0);
        return;
      }
      begin(e.x, e.y);
      settle(
        DOUBLE_TAP_SCALE,
        zoomOffset(originX.value, originX.value, 0, DOUBLE_TAP_SCALE),
        zoomOffset(originY.value, originY.value, 0, DOUBLE_TAP_SCALE),
      );
    },
  });

  const singleTap = useTapGesture({
    runOnJS: true,
    onDeactivate: (e) => {
      if (!e.canceled) onTap();
    },
  });

  const gesture = useSimultaneousGestures(pinch, pan, useExclusiveGestures(doubleTap, singleTap));

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View
        className="flex-1"
        onLayout={(e) => {
          w.value = e.nativeEvent.layout.width;
          h.value = e.nativeEvent.layout.height;
        }}
      >
        <Animated.View style={[{ flex: 1 }, style]}>
          <Image
            source={url}
            contentFit="contain"
            accessibilityLabel={t('Ảnh toàn màn hình')}
            onLoad={(e) => {
              imageW.value = e.source.width;
              imageH.value = e.source.height;
            }}
            style={{ flex: 1 }}
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
