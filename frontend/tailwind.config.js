/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        xblack: '#000000',
        xdark: '#16181c',
        xborder: '#2f3336',
        xblue: '#1d9bf0',
        xbluehover: '#1a8cd8',
      },
    },
  },
  plugins: [],
};
