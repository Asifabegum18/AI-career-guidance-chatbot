/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          light: '#F8F9FA', // Off-white background
          lavender: '#E8E8FD', // Soft lavender accent
          blue: '#DCE4F7', // Muted blue
          mint: '#D8F3E5', // Pale mint
          peach: '#FCE7D6', // Soft peach
          charcoal: '#1F2937', // Dark charcoal text
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
