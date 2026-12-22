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
          50: '#F6F5F2',
          100: '#EFEDE7',
          200: '#E8E5DF',
          300: '#DCD8D0',
          400: '#E3D2AE',
          500: '#B8964E',
          600: '#A67C40',
          700: '#8A6630',
          800: '#70521F',
          900: '#5A4219',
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
