/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        navy:  { DEFAULT: '#0B1D35', light: '#132845', border: '#1E3A5F' },
        sky:   { DEFAULT: '#1D4ED8', light: '#2563EB' },
        bg:    '#F0F4F8',
        line:  '#E2E8F0',
        pass:  '#16A34A',
        warn:  '#D97706',
        fail:  '#DC2626',
        brand: '#D4560A',
      },
      fontFamily: {
        sans: ['Inter_400Regular'],
        medium: ['Inter_500Medium'],
        semibold: ['Inter_600SemiBold'],
        bold: ['Inter_700Bold'],
        black: ['Inter_900Black'],
      },
    },
  },
  plugins: [],
};
