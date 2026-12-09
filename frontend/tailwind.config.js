/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4f9',
          100: '#e1e9f2',
          200: '#c3d3e6',
          300: '#94b3d3',
          400: '#5e8ebe',
          500: '#386fa8',
          600: '#27578d',
          700: '#204672',
          800: '#1c3c5f',
          900: '#0f233a',
          950: '#081423',
        },
        lpu: {
          gold: '#f59e0b',
          amber: '#d97706',
          orange: '#ea580c',
          navy: '#0f172a',
        },
        vacant: {
          DEFAULT: '#10b981',
          light: '#ecfdf5',
          border: '#a7f3d0',
          dark: '#047857',
        },
        occupied: {
          DEFAULT: '#ef4444',
          light: '#fef2f2',
          border: '#fecaca',
          dark: '#b91c1c',
        },
        upcoming: {
          DEFAULT: '#f59e0b',
          light: '#fffbeb',
          border: '#fde68a',
          dark: '#b45309',
        },
        unupdated: {
          DEFAULT: '#64748b',
          light: '#f8fafc',
          border: '#cbd5e1',
          dark: '#475569',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(15, 23, 42, 0.08)',
        'card': '0 8px 30px rgba(0, 0, 0, 0.06)',
        'elevated': '0 20px 40px -15px rgba(15, 35, 58, 0.15)',
      }
    },
  },
  plugins: [],
}
