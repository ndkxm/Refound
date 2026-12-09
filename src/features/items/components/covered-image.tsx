import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { COVER_COLOR, type CoverMark } from '../utils/cover-strokes';

type Size = { width: number; height: number };

type Props = {
  uri: string;
  marks: CoverMark[];
  /** Kích thước dự phòng trước khi ảnh tải xong (lấy từ lúc chọn ảnh). */
  size: Size;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  onSize?: (size: Size) => void;
  onError?: () => void;
};

/**
 * Ảnh gốc (contain) với các nét che vẽ bằng SVG đè lên. `viewBox` theo kích thước ảnh và `meet` căn giữa giống
 * `contentFit="contain"`, nên nét nằm đúng chỗ ở mọi cỡ khung. Server vẽ lại đúng các nét này lên bản công khai.
 */
export function CoveredImage({ uri, marks, size: fallback, style, onSize, ...rest }: Props) {
  const [size, setSize] = useState(fallback);
  const { width: w, height: h } = size;
  const long = Math.max(w, h);

  return (
    <View style={style}>
      <Image
        source={{ uri }}
        contentFit="contain"
        style={StyleSheet.absoluteFill}
        accessibilityLabel={rest.accessibilityLabel}
        onLoad={(e) => {
          const next = { width: e.source.width, height: e.source.height };
          setSize(next);
          onSize?.(next);
        }}
        onError={rest.onError}
      />
      <Svg
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="xMidYMid meet"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        {marks.map((m, i) => {
          if (m.kind === 'rect') {
            return (
              <Rect
                key={i}
                x={m.x * w}
                y={m.y * h}
                width={m.width * w}
                height={m.height * h}
                fill={COVER_COLOR}
              />
            );
          }
          const stroke = m.width * long;
          const [first, ...others] = m.points;
          if (others.length === 0) {
            return (
              <Circle key={i} cx={first.x * w} cy={first.y * h} r={stroke / 2} fill={COVER_COLOR} />
            );
          }
          const d = `M${first.x * w} ${first.y * h}${others.map((p) => `L${p.x * w} ${p.y * h}`).join('')}`;
          return (
            <Path
              key={i}
              d={d}
              stroke={COVER_COLOR}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          );
        })}
      </Svg>
    </View>
  );
}
