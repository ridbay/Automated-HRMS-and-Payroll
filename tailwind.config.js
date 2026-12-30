/** @type {import('tailwindcss').Config} */

// Design tokens. The scales below REPLACE Tailwind's defaults on purpose: a class
// outside them (p-5, text-[10px], rounded-[3rem], shadow-2xl) generates no CSS.
// src/test/designTokens.test.ts fails the build if one is reintroduced.
const space = {
  0: '0px',
  px: '1px',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  6: '24px',
  8: '32px',
  12: '48px',
};

export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    padding: space,
    gap: space,
    space,
    margin: { ...space, auto: 'auto' },
    fontSize: {
      xs: ['12px', { lineHeight: '16px' }],
      sm: ['14px', { lineHeight: '20px' }],
      base: ['16px', { lineHeight: '24px' }],
      xl: ['20px', { lineHeight: '28px', letterSpacing: '-0.01em' }],
      '2xl': ['24px', { lineHeight: '32px', letterSpacing: '-0.02em' }],
      '3xl': ['32px', { lineHeight: '40px', letterSpacing: '-0.02em' }],
    },
    fontWeight: { normal: '400', medium: '500', semibold: '600' },
    borderRadius: { none: '0', sm: '4px', lg: '8px', xl: '12px', full: '9999px' },
    boxShadow: {
      none: 'none',
      sm: '0 1px 2px 0 rgb(15 23 42 / 0.06)', // raised: active segment, thumb
      lg: '0 8px 24px -4px rgb(15 23 42 / 0.12)', // floating: menus, popovers
      xl: '0 24px 48px -12px rgb(15 23 42 / 0.24)', // modal: dialogs, drawers
    },
    zIndex: {
      auto: 'auto', 0: '0', 10: '10', 20: '20', 30: '30', 40: '40', 50: '50',
      drawer: '60', modal: '100', dialog: '200', toast: '300',
    },
    extend: {
      height: { panel: '60vh', canvas: 'calc(100vh - 256px)' },
      minHeight: { panel: '60vh' },
      maxHeight: { panel: '60vh', dialog: '90vh' },
      maxWidth: { bubble: '80%' },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        indigo: {
          50: 'rgb(var(--color-primary-50) / <alpha-value>)',
          100: 'rgb(var(--color-primary-100) / <alpha-value>)',
          200: 'rgb(var(--color-primary-200) / <alpha-value>)',
          300: 'rgb(var(--color-primary-300) / <alpha-value>)',
          400: 'rgb(var(--color-primary-400) / <alpha-value>)',
          500: 'rgb(var(--color-primary-500) / <alpha-value>)',
          600: 'rgb(var(--color-primary-600) / <alpha-value>)',
          700: 'rgb(var(--color-primary-700) / <alpha-value>)',
          800: 'rgb(var(--color-primary-800) / <alpha-value>)',
          900: 'rgb(var(--color-primary-900) / <alpha-value>)',
          950: 'rgb(var(--color-primary-950) / <alpha-value>)',
        },
        brand: {
          50: 'rgb(var(--color-primary-50) / <alpha-value>)',
          100: 'rgb(var(--color-primary-100) / <alpha-value>)',
          200: 'rgb(var(--color-primary-200) / <alpha-value>)',
          300: 'rgb(var(--color-primary-300) / <alpha-value>)',
          400: 'rgb(var(--color-primary-400) / <alpha-value>)',
          500: 'rgb(var(--color-primary-500) / <alpha-value>)',
          600: 'rgb(var(--color-primary-600) / <alpha-value>)',
          700: 'rgb(var(--color-primary-700) / <alpha-value>)',
          800: 'rgb(var(--color-primary-800) / <alpha-value>)',
          900: 'rgb(var(--color-primary-900) / <alpha-value>)',
          950: 'rgb(var(--color-primary-950) / <alpha-value>)',
          DEFAULT: 'rgb(var(--color-primary-600) / <alpha-value>)',
        },
      },
    },
  },
  plugins: [],
};
