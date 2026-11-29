const { colors } = require('./src/components/ui/tokens');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Nền, chữ, viền dùng thang stone mặc định của Tailwind (xem tokens.js).
      colors,
      fontSize: {
        display: ['32px', '38px'],
        title: ['20px', '26px'],
        body: ['16px', '24px'],
        label: ['14px', '20px'],
        caption: ['12px', '16px'],
      },
      // Vùng chạm tối thiểu 48dp theo Material (Android là nền tảng chính).
      minHeight: { touch: '48px' },
      minWidth: { touch: '48px' },
      height: { touch: '48px' },
      width: { touch: '48px' },
    },
  },
  plugins: [],
};
