/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans Devanagari"', 'Inter', 'sans-serif'],
        serif: ['"Noto Serif Devanagari"', 'serif'],
      },
    },
  },
  plugins: [],
};