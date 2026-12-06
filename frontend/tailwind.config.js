/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cec: {
          obsidian: '#050505',
          surface: '#0C0A09',
          bot: '#12100E',
          border: '#1C1917',
          borderStrong: '#292524',
          neon: '#EA580C',
          neonHover: '#F97316',
          ember: '#9A3412',
          highlight: '#FB923C',
          text: '#F5F5F4',
          muted: '#A8A29E',
        },
      },
    },
  },
  plugins: [],
}
