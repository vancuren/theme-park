/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        park: {
          green: '#4ade80',
          brown: '#92400e',
          sky: '#7dd3fc',
          gold: '#fbbf24',
        },
      },
    },
  },
  plugins: [],
}
