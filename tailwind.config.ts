import type { Config } from "tailwindcss";

// Design tokens: a restrained, high-contrast palette in the spirit of
// public-service design systems. All text/background pairs meet WCAG 2.2 AA.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#1a1f2b", soft: "#4a5263", faint: "#6b7385" },
        line: "#d8dce4",
        canvas: "#f5f6f8",
        brand: { DEFAULT: "#0b4f9c", dark: "#083a73", light: "#e7f0fa" },
        accent: { DEFAULT: "#c8102e", light: "#fbe9ec" },
        ok: { DEFAULT: "#1e7b34", light: "#e6f4ea" },
        warn: { DEFAULT: "#8a5a00", light: "#fff4dc" },
      },
      fontFamily: {
        sans: ["Inter", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
      },
      maxWidth: { content: "72rem" },
    },
  },
  plugins: [],
};
export default config;
