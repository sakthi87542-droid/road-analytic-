/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Noto Sans Tamil', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Clash Display', 'Space Grotesk', 'Noto Sans Tamil', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        tamil: ['Noto Sans Tamil', 'Inter', 'sans-serif'],
      },
      colors: {
        primary: '#050B09',
        secondary: '#0B1713',
        surface: '#101C18',
        interactive: '#00C99A',
        tealBrand: '#00C99A',
        mint: '#A6FFE0',
        canvas: '#050B09',
        borderSubtle: '#263D34',
        fatal: '#F87171',
        injured: '#FBBF24',
        positive: '#00C99A',
        ink: '#F5F7F6',
        muted: '#A5B5AE',
        navy: {
          50: '#ECFDF7',
          100: '#D1FAEC',
          200: '#A6FFE0',
          300: '#5EEAD4',
          400: '#2DD4BF',
          500: '#00C99A',
          600: '#00B388',
          700: '#101C18',
          800: '#0B1713',
          900: '#07110E',
          950: '#050B09',
        },
      },
    },
  },
  plugins: [],
};
