/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cisco: {
          dark: '#030712',
          card: '#0f172a',
          accent: '#06b6d4',
          accentHover: '#0891b2',
          terminal: '#020617',
          success: '#10b981',
          warning: '#f59e0b',
          danger: '#ef4444',
          grayText: '#94a3b8'
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['Fira Code', 'Courier New', 'monospace']
      }
    },
  },
  plugins: [],
}
