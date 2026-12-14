/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Noto Sans Tamil', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Noto Sans Tamil', 'Inter', 'system-ui', 'sans-serif'],
        tamil: ['Noto Sans Tamil', 'Inter', 'sans-serif'],
      },
      colors: {
        primary: '#071B36',
        secondary: '#123B70',
        interactive: '#2563EB',
        tealBrand: '#0D9488',
        canvas: '#F4F7FB',
        fatal: '#DC2626',
        injured: '#EA8A15',
        positive: '#16A34A',
        ink: '#14213D',
        muted: '#64748B',
        navy: {
          50: '#eef3fa',
          100: '#d8e3f4',
          200: '#b6c9e9',
          300: '#89a7da',
          400: '#5a7fc5',
          500: '#355dae',
          600: '#2563EB',
          700: '#123B70',
          800: '#0d2c56',
          900: '#071B36',
          950: '#041124',
        },
      },
    },
  },
  plugins: [],
};
