import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#FBFAF7",
        card: "#FFFFFF",
        ink: "#1F2730",
        muted: "#616A74",
        faint: "#8A929B",
        hair: "#ECE8E0",
        teal: {
          DEFAULT: "#2E6E6A",
          deep: "#245955",
          soft: "#E4EEEC",
        },
        amber: {
          DEFAULT: "#B97E2F",
          soft: "#F6ECDB",
        },
        signal: {
          strong: "#2E6E6A",
          weak: "#9AA1A8",
        },
      },
      fontFamily: {
        serif: ['"Newsreader"', "Georgia", "serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      maxWidth: {
        reading: "44rem",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(31,39,48,0.04), 0 8px 24px -12px rgba(31,39,48,0.10)",
      },
    },
  },
  plugins: [],
};
export default config;
