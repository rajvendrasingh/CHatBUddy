/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Dark theme
        dark: {
          bg: '#0B141A',
          sidebar: '#111B21',
          panel: '#202C33',
          hover: '#2A3942',
          border: '#2A3942',
          input: '#2A3942',
          msgIn: '#202C33',
          msgOut: '#005C4B',
        },
        // Light theme
        light: {
          bg: '#F5F7FA',
          sidebar: '#FFFFFF',
          panel: '#F0F2F5',
          hover: '#F0F2F5',
          border: '#E9EDEF',
          input: '#F0F2F5',
          msgIn: '#FFFFFF',
          msgOut: '#D9FDD3',
        },
        // Brand colors
        brand: {
          primary: '#00A884',
          primaryDark: '#008F75',
          primaryLight: '#25D366',
        },
        // Text
        text: {
          primary: '#E9EDEF',
          secondary: '#8696A0',
          light: '#111827',
          lightSecondary: '#667781',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-right': 'slideRight 0.3s ease-out',
        'pulse-dot': 'pulseDot 1.5s ease-in-out infinite',
        'bounce-dot': 'bounceDot 1.4s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        slideUp: { '0%': { opacity: 0, transform: 'translateY(10px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        slideRight: { '0%': { opacity: 0, transform: 'translateX(-10px)' }, '100%': { opacity: 1, transform: 'translateX(0)' } },
        pulseDot: { '0%, 100%': { transform: 'scale(1)', opacity: 1 }, '50%': { transform: 'scale(1.2)', opacity: 0.7 } },
        bounceDot: {
          '0%, 80%, 100%': { transform: 'scale(0)' },
          '40%': { transform: 'scale(1)' },
        },
      },
      boxShadow: {
        'msg': '0 1px 0.5px rgba(11,20,26,0.13)',
        'panel': '2px 0 5px rgba(0,0,0,0.1)',
        'dropdown': '0 4px 24px rgba(0,0,0,0.3)',
      },
    },
  },
  plugins: [],
};
