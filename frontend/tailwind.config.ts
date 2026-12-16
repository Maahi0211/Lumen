import type { Config } from "tailwindcss";

/**
 * Lumen design tokens: an Apple-style system. Near-white grey canvas, SF-style
 * type, a single blue accent, soft layered shadows and generous radii.
 * The `brand` scale is the accent (Apple blue at 600).
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#F2F8FF",
          100: "#E3F0FF",
          200: "#C2DEFF",
          300: "#8FC3FF",
          400: "#4FA3FF",
          500: "#2997FF",
          600: "#0071E3",
          700: "#0062C4",
          800: "#004FA0",
          900: "#003A75",
        },
        ink: {
          DEFAULT: "#1D1D1F",
          700: "#424245",
          500: "#6E6E73",
          400: "#86868B",
          300: "#AEAEB2",
        },
        line: {
          DEFAULT: "#E8E8ED",
          strong: "#D2D2D7",
        },
        canvas: "#F5F5F7",
        success: "#30A14E",
        danger: "#FF3B30",
      },
      borderRadius: {
        card: "18px",
        panel: "26px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(0, 0, 0, 0.04), 0 6px 24px -8px rgba(0, 0, 0, 0.06)",
        lift: "0 2px 4px rgba(0, 0, 0, 0.04), 0 18px 40px -12px rgba(0, 0, 0, 0.14)",
        pop: "0 24px 70px -14px rgba(0, 0, 0, 0.30), 0 0 0 0.5px rgba(0, 0, 0, 0.06)",
        canvas: "0 2px 6px rgba(0, 0, 0, 0.05), 0 22px 50px -16px rgba(0, 0, 0, 0.18)",
        glow: "0 8px 24px -6px rgba(0, 113, 227, 0.45)",
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "SF Pro Display",
          "SF Pro Text",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "Segoe UI",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: ["SF Mono", "JetBrains Mono", "ui-monospace", "Menlo", "Consolas", "monospace"],
      },
      fontSize: {
        "2xs": ["10px", "14px"],
      },
      transitionTimingFunction: {
        apple: "cubic-bezier(0.32, 0.72, 0, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
