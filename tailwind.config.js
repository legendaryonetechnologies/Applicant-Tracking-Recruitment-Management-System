/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Figtree', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        border: 'rgb(var(--border) / <alpha-value>)',
        input: 'rgb(var(--input) / <alpha-value>)',
        ring: 'rgb(var(--ring) / <alpha-value>)',
        background: 'rgb(var(--background) / <alpha-value>)',
        foreground: 'rgb(var(--foreground) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--surface) / <alpha-value>)',
          secondary: 'rgb(var(--surface-secondary) / <alpha-value>)',
          elevated: 'rgb(var(--surface-elevated) / <alpha-value>)',
          warm: 'rgb(var(--surface-warm) / <alpha-value>)',
        },
        sidebar: {
          DEFAULT: 'rgb(var(--sidebar-bg) / <alpha-value>)',
          foreground: 'rgb(var(--sidebar-fg) / <alpha-value>)',
          muted: 'rgb(var(--sidebar-muted) / <alpha-value>)',
          border: 'rgb(var(--sidebar-border) / <alpha-value>)',
          hover: 'var(--sidebar-hover)',
          active: 'rgb(var(--sidebar-active) / <alpha-value>)',
          'active-fg': 'rgb(var(--sidebar-active-fg) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'rgb(var(--primary) / <alpha-value>)',
          foreground: 'rgb(var(--primary-foreground) / <alpha-value>)',
          hover: 'rgb(var(--primary-hover) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'rgb(var(--secondary) / <alpha-value>)',
          foreground: 'rgb(var(--secondary-foreground) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
          foreground: 'rgb(var(--accent-foreground) / <alpha-value>)',
        },
        operational: {
          DEFAULT: 'rgb(var(--operational) / <alpha-value>)',
          foreground: '#FFFFFF',
        },
        muted: {
          DEFAULT: 'rgb(var(--muted) / <alpha-value>)',
          foreground: 'rgb(var(--muted-foreground) / <alpha-value>)',
        },
        card: {
          DEFAULT: 'rgb(var(--surface) / <alpha-value>)',
          foreground: 'rgb(var(--foreground) / <alpha-value>)',
        },
        status: {
          completed: '#15803D',
          scheduled: '#2563EB',
          pending: '#B45309',
          rejected: '#B91C1C',
          decision: '#7C3AED',
          inactive: '#64748B',
        },
      },
      borderRadius: {
        card: '10px',
        input: '7px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(48, 34, 56, 0.04), 0 1px 3px rgba(48, 34, 56, 0.05)',
        elevated: '0 8px 24px -4px rgba(48, 34, 56, 0.12), 0 2px 6px -1px rgba(48, 34, 56, 0.06)',
      },
    },
  },
  plugins: [],
};
