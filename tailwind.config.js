/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#FBF8F0',
          100: '#F5EDD8',
          200: '#EBDBB1',
          300: '#DFC98A',
          400: '#D4B76A',
          500: '#C5A55A',
          600: '#B8964E',
          700: '#A67C40',
          800: '#8A6535',
          900: '#6E4F2A',
        },
      },
      fontFamily: {
        serif: ['Playfair Display', 'Georgia', 'serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
