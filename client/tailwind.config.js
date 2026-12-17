/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        offwhite: '#F8F6FF',
        lavender: {
          DEFAULT: '#E9DFFF',
          50: '#F8F6FF',
          100: '#F2ECFF',
          200: '#E9DFFF',
          300: '#D7C4FA',
        },
        lilac: {
          DEFAULT: '#B99AEF',
          400: '#C5AAF3',
          500: '#B99AEF',
          600: '#9F7AE6',
          700: '#845CD6',
        },
        blush: {
          DEFAULT: '#DFAFCB',
          100: '#F9EEF4',
          200: '#F1D9E7',
          300: '#DFAFCB',
          400: '#CE91B5',
        },
        plum: {
          DEFAULT: '#393047',
          900: '#393047',
          700: '#534766',
          500: '#746787',
          400: '#9488A6',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px -10px rgba(57, 48, 71, 0.1)',
        'soft-hover': '0 18px 40px -12px rgba(185, 154, 239, 0.35)',
        card: '0 4px 20px -4px rgba(57, 48, 71, 0.07)',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
    },
  },
  plugins: [],
};
