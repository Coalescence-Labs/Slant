import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Light mode: Cream paper (from CSS variables)
        cream: {
          50: "var(--color-cream-50)",
          100: "var(--color-cream-100)",
          200: "var(--color-cream-200)",
        },
        // Dark mode: Modern sleek dark theme (from CSS variables)
        dark: {
          bg: "var(--color-dark-bg)",
          surface: "var(--color-dark-surface)",
          elevated: "var(--color-dark-elevated)",
          border: "var(--color-dark-border)",
          muted: "var(--color-dark-muted)",
          graphite: "var(--color-dark-graphite)",
          textPrimary: "var(--color-dark-text-primary)",
          textSecondary: "var(--color-dark-text-secondary)",
          textTertiary: "var(--color-dark-text-tertiary)",
        },
        // Accent colors (from CSS variables)
        accent: {
          light: "var(--color-accent-light)",
          "light-hover": "var(--color-accent-light-hover)",
          "light-active": "var(--color-accent-light-active)",
          dark: "var(--color-accent-dark)",
          "dark-hover": "var(--color-accent-dark-hover)",
          "dark-active": "var(--color-accent-dark-active)",
        },
        // Focus ring colors (from CSS variables)
        "focus-ring": {
          light: "var(--color-focus-ring-light)",
          dark: "var(--color-focus-ring-dark)",
        },
        // Legacy colors for backward compatibility
        terracotta: {
          400: "#D4A574",
          500: "#C8966A",
          600: "#B8855F",
          dark: "#E8B88A",
        },
        sage: {
          400: "#9CAF88",
          500: "#8BA374",
          600: "#7A9260",
          dark: "#A8C494",
        },
        amber: {
          400: "#FBBF24",
          500: "#F59E0B",
          dark: "#FCD34D",
        },
        slate: {
          400: "#94A3B8",
          500: "#64748B",
          dark: "#CBD5E1",
        },
      },
      transitionDuration: {
        fast: "150ms",
        base: "200ms",
        slow: "300ms",
        focus: "200ms",
      },
      transitionTimingFunction: {
        focus: "cubic-bezier(0.4, 0, 0.2, 1)",
      },
      maxWidth: {
        "4xl": "56rem",
      },
      fontFamily: {
        sans: [
          "var(--font-satoshi)",
          "var(--font-inter)",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        satoshi: [
          "var(--font-satoshi)",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        inter: [
          "var(--font-inter)",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
export default config;
