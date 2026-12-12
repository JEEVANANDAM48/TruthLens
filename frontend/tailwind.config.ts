import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8FAFC',
        surface: '#FFFFFF',
        subtle: '#F1F5F9',
        ink: {
          primary: '#172033',
          secondary: '#64748B',
        },
        line: '#E5EAF1',
        accent: {
          primary: '#2563EB',
          secondary: '#0EA5A4',
        },
        status: {
          success: '#16A34A',
          warning: '#D97706',
          critical: '#DC2626',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(23, 32, 51, 0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
