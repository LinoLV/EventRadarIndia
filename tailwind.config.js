export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#171412',
          soft: '#3d3630',
          muted: '#6b6259',
        },
        saffron: {
          50: '#fff8ed',
          100: '#ffefd4',
          200: '#ffdba8',
          300: '#ffc070',
          400: '#ff9933',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
        },
        cream: '#fbf8f4',
        paper: '#ffffff',
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'Cambria', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(23,20,18,0.04), 0 8px 24px -12px rgba(23,20,18,0.18)',
        lift: '0 2px 4px rgba(23,20,18,0.05), 0 24px 48px -20px rgba(23,20,18,0.30)',
      },
      maxWidth: {
        page: '1240px',
      },
    },
  },
  plugins: [],
};
