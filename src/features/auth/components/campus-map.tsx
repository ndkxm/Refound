import { StyleSheet, useColorScheme } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { colors } from '@/components/ui/tokens';

const PIN =
  'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0';

const palette = {
  light: {
    ground: colors.brand[100],
    block: colors.brand[50],
    route: colors.brand[700],
    lost: colors.lost[700],
    found: colors.brand[700],
    dot: colors.brand[50],
  },
  dark: {
    ground: colors.brand[950],
    block: colors.brand[900],
    route: colors.brand[300],
    lost: colors.lost[300],
    found: colors.brand[300],
    dot: colors.brand[950],
  },
};

/** Hình trang trí màn đăng nhập: chỗ mất đồ (cam) nối tới chỗ nhặt được (xanh) trên bản đồ trường. */
export function CampusMap() {
  const c = palette[useColorScheme() === 'dark' ? 'dark' : 'light'];
  return (
    <Svg
      // Phủ theo khung cha: để tự nhiên thì tỉ lệ viewBox đẩy khung cao lên ở máy nhỏ.
      style={StyleSheet.absoluteFill}
      width="100%"
      height="100%"
      viewBox="0 0 320 280"
      preserveAspectRatio="xMidYMid slice"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Rect width={320} height={280} fill={c.ground} />
      <G
        transform="rotate(-14 160 140)"
        fill={c.block}
        stroke={c.route}
        strokeOpacity={0.28}
        strokeWidth={1.2}
      >
        <Path d="M-20 8h128v36H36v54h-56z M136 -16h108v48H136z M264 -12h68v80h-24V16h-44z" />
        <Path d="M25 124h112v58h-30v-32H25z M172 56h96v68h-24V81h-72z M-16 208h94v92h-30v-62h-64z M103 219h68v63h-68z" />
        <Rect x={196} y={163} width={143} height={86} rx={43} />
        <Rect x={203} y={170} width={129} height={72} rx={36} fill="none" />
        <Rect x={210} y={177} width={115} height={58} rx={29} fill="none" />
        <Path d="M229 187h78v38h-78z M268 187v38" fill="none" />
        <Circle cx={268} cy={206} r={8} fill="none" />
      </G>
      <Circle cx={92} cy={190} r={20} fill={c.lost} opacity={0.14} />
      <Circle cx={228} cy={114} r={20} fill={c.found} opacity={0.14} />
      <Path
        d="M92 190C140 206 176 170 168 146S190 108 228 114"
        fill="none"
        stroke={c.route}
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray="4 7"
      />
      <G transform="translate(72.8 154.8) scale(1.6)">
        <Path d={PIN} fill={c.lost} />
        <Circle cx={12} cy={10} r={3} fill={c.dot} />
      </G>
      <G transform="translate(208.8 78.8) scale(1.6)">
        <Path d={PIN} fill={c.found} />
        <Circle cx={12} cy={10} r={3} fill={c.dot} />
      </G>
    </Svg>
  );
}
