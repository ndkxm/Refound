// Bảng màu của design system. Một nguồn cho cả tailwind.config.js (className)
// và chỗ cần giá trị màu thật (icon SVG, ActivityIndicator, bản đồ, thanh tab).
// CommonJS vì tailwind.config.js đọc bằng require.
//
// Nền và chữ dùng thang `stone` (xám ấm) có sẵn của Tailwind. Hai màu nghĩa:
// brand (xanh ngọc) cũng là màu tin "nhặt được", lost (cam đất) là màu tin "bị mất".
// Cặp chữ/nền đạt WCAG AA (≥ 4,5:1): 700 trên nền trắng, 300 trên stone-950.

const colors = {
  // teal: 700 trên trắng 5,5:1; 300 trên stone-950 13:1
  brand: {
    50: '#f0fdfa',
    100: '#ccfbf1',
    200: '#99f6e4',
    300: '#5eead4',
    600: '#0d9488',
    700: '#0f766e',
    800: '#115e59',
    900: '#134e4a',
    950: '#042f2e',
  },
  // orange đậm: 700 trên trắng 5,2:1; 300 trên stone-950 11:1
  lost: {
    50: '#fff7ed',
    100: '#ffedd5',
    300: '#fdba74',
    700: '#c2410c',
    800: '#9a3412',
    900: '#7c2d12',
    950: '#431407',
  },
  // red: 700 trên trắng 6,5:1; 300 trên stone-950 10:1
  danger: {
    50: '#fef2f2',
    300: '#fca5a5',
    700: '#b91c1c',
    900: '#7f1d1d',
    950: '#450a0a',
  },
  // amber cho banner cảnh báo (máy chủ đang khởi động)
  warn: {
    100: '#fef3c7',
    800: '#92400e',
    900: '#78350f',
    950: '#451a03',
  },
};

// Thang stone của Tailwind, chép lại các bậc cần dùng ngoài className.
const stone = {
  50: '#fafaf9',
  100: '#f5f5f4',
  200: '#e7e5e4',
  300: '#d6d3d1',
  400: '#a8a29e',
  500: '#78716c',
  700: '#44403c',
  800: '#292524',
  900: '#1c1917',
  950: '#0c0a09',
};

// Màu dùng ngoài className, theo chế độ sáng/tối.
const native = {
  light: {
    text: stone[900],
    muted: stone[500],
    border: stone[200],
    surface: '#ffffff',
    background: stone[50],
    spinner: colors.brand[700],
    placeholder: stone[500],
    // chữ/icon trên nền đậm (nút primary, danger, ghim bản đồ)
    onSolid: '#ffffff',
    // chữ/icon trên lớp phủ tối đặt lên ảnh (nút bỏ ảnh), giống nhau ở hai chế độ
    onOverlay: '#ffffff',
    found: colors.brand[700],
    lost: colors.lost[700],
    danger: colors.danger[700],
    // thang màu bản đồ nhiệt, giống nhau ở hai chế độ (vẽ trên nền bản đồ sáng)
    heatLow: colors.lost[100],
    heatMid: colors.lost[300],
    heatHigh: colors.lost[700],
    heatMax: colors.danger[900],
  },
  dark: {
    text: stone[100],
    muted: stone[400],
    border: stone[800],
    surface: stone[900],
    background: stone[950],
    spinner: colors.brand[300],
    placeholder: stone[400],
    onSolid: stone[950],
    onOverlay: '#ffffff',
    found: colors.brand[300],
    lost: colors.lost[300],
    danger: colors.danger[300],
    heatLow: colors.lost[100],
    heatMid: colors.lost[300],
    heatHigh: colors.lost[700],
    heatMax: colors.danger[900],
  },
};

// Logo Google theo bộ màu chính thức (nút "Tiếp tục với Google").
const google = { blue: '#4285F4', green: '#34A853', yellow: '#FBBC05', red: '#EA4335' };

module.exports = { colors, stone, native, google };
