import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#080F1D',
          900: '#0C172B',
          800: '#10243C',
          700: '#183354',
        },
        cyan: {
          brand: '#21C5E8',
        },
        violet: {
          brand: '#8066E8',
        },
        cloud: {
          white: '#F5F7FB',
        },
        status: {
          verified: '#20B889',
          warning: '#E8A33C',
          critical: '#E45865',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        forensic: '0 20px 50px -15px rgba(8, 15, 29, 0.55)',
        panel: '0 1px 2px rgba(8, 15, 29, 0.06), 0 8px 24px -12px rgba(8, 15, 29, 0.14)',
      },
    },
  },
  plugins: [],
};

export default config;
