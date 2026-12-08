// Bảng màu của design system. Một nguồn cho cả tailwind.config.js (className)
// và chỗ cần giá trị màu thật (icon SVG, ActivityIndicator, bản đồ, thanh tab).
// CommonJS vì tailwind.config.js đọc bằng require.
//
// Nền giấy ấm, chữ màu mực. Tin nhặt được dùng xanh lá, tin bị mất dùng cam đất.

const colors = {
  brand: {
    50: '#edf3e9',
    100: '#dce9d7',
    200: '#bed4b9',
    300: '#accfa6',
    600: '#487253',
    700: '#315e42',
    800: '#294c36',
    900: '#203e2c',
    950: '#172d21',
  },
  lost: {
    50: '#fbefe5',
    100: '#f6dfca',
    300: '#edb38b',
    700: '#974b28',
    800: '#783c22',
    900: '#5e301e',
    950: '#372319',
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

// Dùng cùng thang trung tính cho NativeWind và các thành phần native.
const stone = {
  50: '#f8f7f1',
  100: '#f0efe6',
  200: '#deded2',
  300: '#c2c4b6',
  400: '#a4a79a',
  500: '#65665c',
  600: '#505348',
  700: '#3c4038',
  800: '#2e332c',
  900: '#1e241f',
  950: '#141914',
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

module.exports = { colors: { ...colors, stone }, stone, native, google };
