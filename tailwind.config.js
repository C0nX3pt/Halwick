/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      fontFamily: {
        display: ['Cinzel_700Bold'],
        sans: ['Nunito_600SemiBold'],
        heavy: ['Nunito_800ExtraBold'],
      },
      colors: require('./src/ui/palette.js'),
    },
  },
  plugins: [],
};
