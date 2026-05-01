import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      animation: {
        'pulse-once': 'pulse-once 2s ease-out forwards',
      },
      keyframes: {
        'pulse-once': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '15%': { opacity: '1', transform: 'translateY(0)' },
          '85%': { opacity: '1', transform: 'translateY(0)' },
          '100%': { opacity: '0', transform: 'translateY(-4px)' },
        },
      },
      colors: {
        surface: '#f8f9fa',
        border: '#e5e7eb',
        primary: '#3b82f6',
        'code-bg': '#f0f1f3',
        'code-border': '#3b82f6',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', '"Noto Sans SC"', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'Consolas', 'monospace'],
      },
      typography: {
        DEFAULT: {
          css: {
            maxWidth: 'none',
            pre: {
              backgroundColor: '#f0f1f3',
              borderLeft: '4px solid #3b82f6',
              padding: '12px 16px',
              borderRadius: '0',
            },
            code: {
              backgroundColor: '#f0f1f3',
              padding: '2px 4px',
              borderRadius: '4px',
              fontWeight: '400',
            },
            'code::before': { content: '""' },
            'code::after': { content: '""' },
          },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
