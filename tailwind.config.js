/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Figtree', 'Segoe UI', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Figtree', 'sans-serif'],
      },
      colors: {
        ground: '#E9EBEE',
        surface: '#FFFFFF',
        sunken: '#F4F5F7',
        line: '#E1E3E7',
        'line-soft': '#ECEDF0',
        ink: { DEFAULT: '#16181D', 2: '#3D424B', 3: '#5E636C' },
        brand: { DEFAULT: '#2152E8', hover: '#1A43C4', soft: '#E6EDFF', ink: '#1D47C8', line: '#C9D5FA' },
        ok: { DEFAULT: '#1E9E5A', soft: '#E3F6EA', ink: '#146C3A', line: '#A9DDBC' },
        warn: { DEFAULT: '#E0A100', soft: '#FFF1D6', ink: '#7A5200', line: '#F2D48C' },
        alert: { DEFAULT: '#D9622B', soft: '#FDEBDD', ink: '#8A3A12', line: '#F3C3A5' },
        bad: { DEFAULT: '#D93A2F', soft: '#FDECEA', ink: '#B3261E', line: '#F3BDB7' },
        ai: { DEFAULT: '#6B4FD8', soft: '#F0EDFF', ink: '#4A32B0', line: '#D3C9FA' },
      },
      borderRadius: { panel: '20px' },
      boxShadow: {
        pop: '0 24px 60px -20px rgba(22,24,29,.35)',
        lift: '0 8px 20px -14px rgba(33,82,232,.45)',
      },
    },
  },
  plugins: [],
};
