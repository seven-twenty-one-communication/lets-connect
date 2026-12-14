import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        neon: {
          bg: '#0D081A',
          surface: '#1A1030',
          surfaceLight: '#261844',
          border: '#342454',
          primary: '#E11D74',
          secondary: '#00D4FF',
          accent: '#FFB800',
          online: '#10B981',
          busy: '#F43F5E',
        },
      },
      boxShadow: {
        neon: '0 0 28px rgba(225, 29, 116, 0.22)',
        cyanGlow: '0 0 24px rgba(0, 212, 255, 0.16)',
      },
    },
  },
  plugins: [],
};

export default config;
