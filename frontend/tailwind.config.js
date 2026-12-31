/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#1C30A3',
          hover: '#243BBF',
          deep: '#0E1A5C',
          dark: '#091242',
          soft: '#EEF2FF',
          canvas: '#F3F6FC',
          border: '#E2E8F0',
        },
        status: {
          lunas: '#0F766E',
          warning: '#B45309',
          boncos: '#B91C1C',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        card: '0 4px 20px -2px rgba(28, 48, 163, 0.06), 0 1px 4px rgba(14, 26, 92, 0.04)',
        'card-lg': '0 12px 32px -4px rgba(28, 48, 163, 0.14)',
      },
    },
  },
  plugins: [],
};
