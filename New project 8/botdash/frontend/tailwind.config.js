/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        // Custom dark palette
        surface: {
          0: '#0a0a0f',
          1: '#0f0f1a',
          2: '#141421',
          3: '#1a1a2e',
          4: '#1f1f3a',
        },
        border: {
          DEFAULT: 'rgba(255,255,255,0.06)',
          bright: 'rgba(255,255,255,0.12)',
        },
        accent: {
          DEFAULT: '#5b6cff',
          hover: '#6e7dff',
          muted: 'rgba(91,108,255,0.15)',
          glow: 'rgba(91,108,255,0.3)',
        },
        success: { DEFAULT: '#22d3a0', muted: 'rgba(34,211,160,0.12)' },
        danger: { DEFAULT: '#ff4d6d', muted: 'rgba(255,77,109,0.12)' },
        warning: { DEFAULT: '#f59e0b', muted: 'rgba(245,158,11,0.12)' },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'shimmer': 'shimmer 2s infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        slideUp: { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
