import type { Config } from "tailwindcss";

const rgb = (token: string) => `rgb(var(${token}) / <alpha-value>)`;

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./features/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./providers/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", lg: "1.5rem" },
      screens: { "2xl": "1440px" },
    },
    extend: {
      colors: {
        // Semantic surfaces
        canvas: rgb("--bg-canvas"),
        surface: rgb("--bg-surface"),
        subtle: rgb("--bg-subtle"),
        muted: rgb("--bg-muted"),
        overlay: rgb("--bg-overlay"),

        // Borders
        border: {
          DEFAULT: rgb("--border-default"),
          subtle: rgb("--border-subtle"),
          strong: rgb("--border-strong"),
        },

        // Foreground
        fg: {
          DEFAULT: rgb("--fg-primary"),
          secondary: rgb("--fg-secondary"),
          muted: rgb("--fg-muted"),
          "on-accent": rgb("--fg-on-accent"),
          "on-risk": rgb("--fg-on-risk"),
        },

        // Brand (single accent)
        brand: {
          50: rgb("--brand-50"),
          100: rgb("--brand-100"),
          500: rgb("--brand-500"),
          600: rgb("--brand-600"),
          700: rgb("--brand-700"),
          DEFAULT: rgb("--brand-500"),
        },

        // Risk semantic — used for ALL risk indication
        risk: {
          low: rgb("--risk-low"),
          "low-bg": rgb("--risk-low-bg"),
          medium: rgb("--risk-medium"),
          "medium-bg": rgb("--risk-medium-bg"),
          high: rgb("--risk-high"),
          "high-bg": rgb("--risk-high-bg"),
          critical: rgb("--risk-critical"),
          "critical-bg": rgb("--risk-critical-bg"),
        },

        // Operational status (not risk)
        status: {
          info: rgb("--status-info"),
          success: rgb("--status-success"),
          warning: rgb("--status-warning"),
          danger: rgb("--status-danger"),
        },

        // Sidebar
        sidebar: {
          DEFAULT: rgb("--sidebar-bg"),
          fg: rgb("--sidebar-fg"),
          "fg-active": rgb("--sidebar-fg-active"),
          "active-bg": rgb("--sidebar-active-bg"),
          border: rgb("--sidebar-border"),
        },

        // Charts (theme-aware)
        chart: {
          1: rgb("--chart-1"),
          2: rgb("--chart-2"),
          3: rgb("--chart-3"),
          4: rgb("--chart-4"),
          5: rgb("--chart-5"),
        },

        // shadcn compat shims (HSL — kept for primitives)
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
      },

      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },

      // Calmer, designer-grade modular scale
      fontSize: {
        "display-lg": ["2.5rem", { lineHeight: "1.1", letterSpacing: "-0.025em", fontWeight: "600" }],
        display: ["2rem", { lineHeight: "1.15", letterSpacing: "-0.02em", fontWeight: "600" }],
        h1: ["1.75rem", { lineHeight: "1.2", letterSpacing: "-0.015em", fontWeight: "600" }],
        h2: ["1.375rem", { lineHeight: "1.3", letterSpacing: "-0.01em", fontWeight: "600" }],
        h3: ["1.125rem", { lineHeight: "1.4", fontWeight: "600" }],
        body: ["0.9375rem", { lineHeight: "1.55" }],
        sm: ["0.8125rem", { lineHeight: "1.5" }],
        xs: ["0.75rem", { lineHeight: "1.45", letterSpacing: "0.005em" }],
        micro: ["0.6875rem", { lineHeight: "1.4", letterSpacing: "0.04em", fontWeight: "500" }],
      },

      borderRadius: {
        sm: "var(--radius-sm)",
        DEFAULT: "var(--radius)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
      },

      boxShadow: {
        xs: "var(--shadow-xs)",
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        "ring-brand": "0 0 0 4px rgb(var(--brand-500) / 0.12)",
        "ring-risk-critical": "0 0 0 4px rgb(var(--risk-critical) / 0.16)",
      },

      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
