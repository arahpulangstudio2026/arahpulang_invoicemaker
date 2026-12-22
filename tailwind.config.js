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
          300: '#DDD9D0',
          400: '#C9A96A',
          500: '#A67C40',
          600: '#8A6630',
          700: '#7A5A28',
          800: '#6E5124',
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
