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
      <G fill={c.block} transform="rotate(-14 160 140)">
        <Rect x={-60} y={-60} width={130} height={110} rx={14} />
        <Rect x={86} y={-60} width={96} height={110} rx={14} />
        <Rect x={198} y={-60} width={190} height={84} rx={14} />
        <Rect x={-60} y={66} width={92} height={104} rx={14} />
        <Rect x={48} y={66} width={134} height={104} rx={14} />
        <Rect x={198} y={40} width={84} height={130} rx={14} />
        <Rect x={298} y={40} width={90} height={130} rx={14} />
        <Rect x={-60} y={186} width={150} height={160} rx={14} />
        <Rect x={106} y={186} width={110} height={160} rx={14} />
        <Rect x={232} y={186} width={156} height={160} rx={14} />
      </G>
      <Circle cx={92} cy={190} r={40} fill={c.lost} opacity={0.14} />
      <Circle cx={228} cy={114} r={40} fill={c.found} opacity={0.14} />
      <Path
        d="M92 190C140 206 176 170 168 146S190 108 228 114"
        fill="none"
        stroke={c.route}
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray="1 9"
      />
      <G transform="translate(62 135) scale(2.5)">
        <Path d={PIN} fill={c.lost} />
        <Circle cx={12} cy={10} r={3} fill={c.dot} />
      </G>
      <G transform="translate(198 59) scale(2.5)">
        <Path d={PIN} fill={c.found} />
        <Circle cx={12} cy={10} r={3} fill={c.dot} />
      </G>
    </Svg>
  );
}
