/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#eef2f9',
          100: '#d7e0f0',
          200: '#b3c4e2',
          300: '#859fcf',
          400: '#5677b8',
          500: '#37589c',
          600: '#27437f',
          700: '#1d3465',
          800: '#13244a',
          900: '#0b1733',
          950: '#060e21',
        },
      },
    },
  },
  plugins: [],
};
