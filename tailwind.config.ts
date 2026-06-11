import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#070716",
        navy: "#16164a",
        "navy-2": "#1d1d5e",
        blue: "#2140bc",
        "blue-bright": "#4d6df2",
        up: "#2ee6a8",
        down: "#ff5d5d",
        idle: "#6b6b8f",
      },
      fontFamily: {
        sans: ["var(--font-archivo)", "sans-serif"],
        mono: ["var(--font-plex-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
