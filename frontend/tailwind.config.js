/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#08090e',
        charcoal: '#0e1018',
        surface: '#141624',
        surfaceLight: '#1b1e30',
        violetGlow: '#8b5cf6',
        electricPurple: '#a855f7',
        cyanAccent: '#06b6d4',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 25px rgba(139, 92, 246, 0.25)',
        cyanGlow: '0 0 25px rgba(6, 182, 212, 0.2)',
      },
    },
  },
  plugins: [],
};
