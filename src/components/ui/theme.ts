import { useColorScheme } from 'react-native';

import { native } from './tokens';

export type ThemeColors = (typeof native)['light'];

/** Màu thật theo chế độ sáng/tối, cho chỗ không dùng được className (SVG, bản đồ, thanh tab). */
export function useThemeColors(): ThemeColors {
  return native[useColorScheme() === 'dark' ? 'dark' : 'light'];
}
