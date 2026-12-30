/** @type {import('tailwindcss').Config} */

// Design tokens. The scales below REPLACE Tailwind's defaults on purpose: a class
// outside them (p-5, text-[10px], rounded-[3rem], shadow-2xl) generates no CSS.
// Elevation reads as a ladder: xs resting card, sm control, md hovered card,
// lg floating menu, xl dialog. Every shadow is tinted with the ink neutral.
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
  16: '64px', // public pages only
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
      '3xl': ['32px', { lineHeight: '40px', letterSpacing: '-0.025em' }],
      '4xl': ['44px', { lineHeight: '48px', letterSpacing: '-0.035em' }], // public pages only
    },
    fontWeight: { normal: '400', medium: '500', semibold: '600' },
    borderRadius: { none: '0', sm: '6px', lg: '8px', xl: '12px', full: '9999px' },
    boxShadow: {
      none: 'none',
      xs: '0 1px 2px 0 rgb(18 20 28 / 0.04), 0 1px 1px 0 rgb(18 20 28 / 0.02)',
      sm: '0 1px 2px 0 rgb(18 20 28 / 0.10), 0 0 0 1px rgb(18 20 28 / 0.04)',
      md: '0 2px 4px -1px rgb(18 20 28 / 0.05), 0 8px 16px -6px rgb(18 20 28 / 0.10)',
      lg: '0 0 0 1px rgb(18 20 28 / 0.04), 0 4px 8px -2px rgb(18 20 28 / 0.06), 0 16px 32px -8px rgb(18 20 28 / 0.16)',
      xl: '0 0 0 1px rgb(18 20 28 / 0.05), 0 8px 16px -4px rgb(18 20 28 / 0.08), 0 32px 64px -16px rgb(18 20 28 / 0.30)',
    },
    zIndex: {
      auto: 'auto', 0: '0', 10: '10', 20: '20', 30: '30', 40: '40', 50: '50',
      drawer: '60', modal: '100', dialog: '200', toast: '300',
    },
    extend: {
      height: { panel: '60vh', canvas: 'calc(100vh - 256px)' },
      minHeight: { panel: '60vh' },
      maxHeight: { panel: '60vh', dialog: '90vh' },
      maxWidth: { bubble: '80%', page: '1440px' },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        // Headings and figures. Geist draws its own naira sign, so amounts never mix fonts.
        display: ['Geist', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // The neutral. Close to grey with a trace of blue, so it sits quietly beside
        // any tenant's brand colour. Named slate because every view already uses it.
        slate: {
          50: '#f7f7f9',
          100: '#efeff3',
          200: '#e4e4ea',
          300: '#d0d1da',
          400: '#9a9cab',
          500: '#636675',
          600: '#4a4d5c',
          700: '#353846',
          800: '#22242f',
          900: '#12141c',
          950: '#0a0b10',
        },
        // The dark surface: navigation, public pages. Mixed with the tenant's own hue.
        ink: 'var(--ink)',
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
