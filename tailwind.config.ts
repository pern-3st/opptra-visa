import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        opptra: {
          navy: '#131A48',
          orange: '#FF5800',
          'orange-hover': '#FF8C4F',
          yellow: '#FFFCE8',
          grey: '#5A5A5A',
          'grey-light': '#CECECE',
        },
      },
      fontFamily: {
        heading: ['var(--font-spectral)', 'Georgia', 'serif'],
        body: ['var(--font-raleway)', 'Segoe UI', 'sans-serif'],
      },
      maxWidth: {
        readable: '720px',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
