/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#e8eef5',
          100: '#c5d4e6',
          400: '#4a7aad',
          600: '#1e3a5f',
          700: '#183152',
          800: '#122644',
          900: '#0f2340',
        },
        teal: {
          400: '#34b39e',
          500: '#0f7b6c',
          600: '#0d6b5e',
          700: '#0a5a4f',
        }
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
