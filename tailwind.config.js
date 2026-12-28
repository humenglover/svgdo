/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["selector", "html.dark"],
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: [
    "./src/**/*.{ts,tsx,js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        "bg-base": "var(--color-bg-base)",
        "bg-surface": "var(--color-bg-surface)",
        "bg-raised": "var(--color-bg-raised)",
        "bg-subtle": "var(--color-bg-subtle)",
        "bg-muted": "var(--color-bg-muted)",

        "text-primary": "var(--color-text-primary)",
        "text-secondary": "var(--color-text-secondary)",
        "text-tertiary": "var(--color-text-tertiary)",
        "text-quaternary": "var(--color-text-quaternary)",
        "on-accent": "var(--color-text-on-accent)",

        border: {
          DEFAULT: "var(--color-border)",
          strong: "var(--color-border-strong)",
        },
        "border-default": "var(--color-border)",
        "border-strong": "var(--color-border-strong)",

        fill: {
          primary: "var(--color-fill-primary)",
          secondary: "var(--color-fill-secondary)",
          tertiary: "var(--color-fill-tertiary)",
          quaternary: "var(--color-fill-quaternary)",
        },
        "fill-1": "var(--color-fill-primary)",
        "fill-2": "var(--color-fill-secondary)",
        "fill-3": "var(--color-fill-tertiary)",
        "fill-4": "var(--color-fill-quaternary)",

        blue: {
          DEFAULT: "var(--color-blue)",
          hover: "var(--color-blue-hover)",
          muted: "var(--color-blue-muted)",
          foreground: "var(--color-blue-foreground)",
        },
        green: {
          DEFAULT: "var(--color-green)",
          hover: "var(--color-green-hover)",
          muted: "var(--color-green-muted)",
          foreground: "var(--color-green-foreground)",
        },
        red: {
          DEFAULT: "var(--color-red)",
          hover: "var(--color-red-hover)",
          muted: "var(--color-red-muted)",
          foreground: "var(--color-red-foreground)",
        },
        orange: {
          DEFAULT: "var(--color-orange)",
          hover: "var(--color-orange-hover)",
          muted: "var(--color-orange-muted)",
          foreground: "var(--color-orange-foreground)",
        },
        yellow: {
          DEFAULT: "var(--color-yellow)",
          hover: "var(--color-yellow-hover)",
          muted: "var(--color-yellow-muted)",
          foreground: "var(--color-yellow-foreground)",
        },
        purple: {
          DEFAULT: "var(--color-purple)",
          hover: "var(--color-purple-hover)",
          muted: "var(--color-purple-muted)",
          foreground: "var(--color-purple-foreground)",
        },
        indigo: {
          DEFAULT: "var(--color-indigo)",
          hover: "var(--color-indigo-hover)",
          muted: "var(--color-indigo-muted)",
          foreground: "var(--color-indigo-foreground)",
        },
        pink: {
          DEFAULT: "var(--color-pink)",
          hover: "var(--color-pink-hover)",
          muted: "var(--color-pink-muted)",
          foreground: "var(--color-pink-foreground)",
        },
        teal: {
          DEFAULT: "var(--color-teal)",
          hover: "var(--color-teal-hover)",
          muted: "var(--color-teal-muted)",
          foreground: "var(--color-teal-foreground)",
        },

        primary: {
          DEFAULT: "var(--color-text-primary)",
          hover: "var(--color-primary-hover)",
          muted: "var(--color-primary-muted)",
          foreground: "var(--color-primary-foreground)",
        },
        secondary: "var(--color-text-secondary)",
        tertiary: "var(--color-text-tertiary)",
        quaternary: "var(--color-text-quaternary)",

        gray: {
          50: "var(--color-gray-50)",
          100: "var(--color-gray-100)",
          200: "var(--color-gray-200)",
          300: "var(--color-gray-300)",
          400: "var(--color-gray-400)",
          500: "var(--color-gray-500)",
          600: "var(--color-gray-600)",
          700: "var(--color-gray-700)",
          800: "var(--color-gray-800)",
          900: "var(--color-gray-900)",
          950: "var(--color-gray-950)",
        },
      },
      textColor: {
        primary: {
          DEFAULT: "var(--color-text-primary)",
          foreground: "var(--color-primary-foreground)",
        },
        secondary: "var(--color-text-secondary)",
        tertiary: "var(--color-text-tertiary)",
        quaternary: "var(--color-text-quaternary)",
        "on-accent": "var(--color-text-on-accent)",
      },
      borderRadius: {
        xs: "var(--radius-xs)",
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
        "2xl": "var(--radius-xl)",
        full: "var(--radius-full)",
      },
      boxShadow: {
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        DEFAULT: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        xl: "var(--shadow-xl)",
      },
      fontFamily: {
        sans: [
          "-apple-system", "BlinkMacSystemFont", "SF Pro Display", "Inter",
          "Segoe UI", "Helvetica Neue", "Arial", "PingFang SC", "Microsoft YaHei", "sans-serif"
        ],
        mono: [
          "SF Mono", "JetBrains Mono", "Fira Code", "Consolas", "monospace"
        ],
      },
    },
  },
  plugins: [require("tailwindcss-animate"), require("@tailwindcss/typography")],
};
