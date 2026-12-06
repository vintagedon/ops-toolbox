/**
 * @file tailwind.config.js
 * @description Tailwind v3 config consuming Sentinel semantic tokens — default palette disabled
 * @author vintagedon
 * @license MIT
 * @see https://github.com/radioastronomyio/ops-toolbox
 */

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['selector', '[data-theme="ember"]'],
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // StatusBadge selects these existing semantic classes from its taxonomy.
  safelist: ['text-status-success', 'text-status-error', 'text-status-warning', 'text-status-info', 'text-status-neutral'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      canvas: 'rgb(from var(--color-bg-base) r g b / <alpha-value>)',
      bg: 'rgb(from var(--ops-bg) r g b / <alpha-value>)',
      surface: {
        1: 'rgb(from var(--ops-surface-1) r g b / <alpha-value>)',
        2: 'rgb(from var(--ops-surface-2) r g b / <alpha-value>)',
        3: 'rgb(from var(--ops-surface-3) r g b / <alpha-value>)',
      },
      border: {
        subtle: 'rgb(from var(--ops-border-subtle) r g b / <alpha-value>)',
        DEFAULT: 'rgb(from var(--color-border-default) r g b / <alpha-value>)',
        strong: 'rgb(from var(--color-text-secondary) r g b / <alpha-value>)',
      },
      text: {
        primary: 'rgb(from var(--ops-text-primary) r g b / <alpha-value>)',
        secondary: 'rgb(from var(--ops-text-secondary) r g b / <alpha-value>)',
        muted: 'rgb(from var(--ops-text-muted) r g b / <alpha-value>)',
      },
      accent: {
        DEFAULT: 'rgb(from var(--color-accent-brand) r g b / <alpha-value>)',
        hover: 'rgb(from var(--color-accent-hover) r g b / <alpha-value>)',
        muted: 'rgb(from var(--color-accent-subtle) r g b / <alpha-value>)',
        text: 'rgb(from var(--ops-accent-text) r g b / <alpha-value>)',
      },
      'on-fill': 'rgb(from var(--color-on-fill) r g b / <alpha-value>)',
      'on-warning': 'rgb(from var(--color-on-warning) r g b / <alpha-value>)',
      status: {
        success: 'rgb(from var(--color-status-success) r g b / <alpha-value>)',
        error: 'rgb(from var(--color-status-danger) r g b / <alpha-value>)',
        warning: 'rgb(from var(--color-status-warning) r g b / <alpha-value>)',
        info: 'rgb(from var(--color-status-info) r g b / <alpha-value>)',
        neutral: 'rgb(from var(--color-status-neutral) r g b / <alpha-value>)',
      },
      category: {
        networking: 'rgb(from var(--color-chart-1) r g b / <alpha-value>)',
        security: 'rgb(from var(--color-chart-5) r g b / <alpha-value>)',
        data: 'rgb(from var(--color-chart-2) r g b / <alpha-value>)',
        developer: 'rgb(from var(--color-chart-4) r g b / <alpha-value>)',
      },
    },
    borderRadius: {
      none: '0px',
      sm: '2px',
      DEFAULT: '4px',
      md: '6px',
      lg: '8px',
      full: '9999px',
    },
    boxShadow: {
      sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
      DEFAULT: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
      none: '0 0 #0000',
    },
    extend: {
      textColor: {
        accent: { DEFAULT: 'rgb(from var(--ops-accent-text) r g b / <alpha-value>)' },
        status: {
          success: 'rgb(from var(--ops-status-success-text) r g b / <alpha-value>)',
          error: 'rgb(from var(--ops-status-error-text) r g b / <alpha-value>)',
          warning: 'rgb(from var(--ops-status-warning-text) r g b / <alpha-value>)',
          info: 'rgb(from var(--ops-status-info-text) r g b / <alpha-value>)',
          neutral: 'rgb(from var(--ops-status-neutral-text) r g b / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['var(--font-family-sans)', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['var(--font-family-mono)', 'ui-monospace', 'SFMono-Regular', 'SF Mono', 'Menlo', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
