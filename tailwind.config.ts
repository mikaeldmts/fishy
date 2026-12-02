import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#0d1b24",
        deep: "#102a36",
        night: "#0a1a22",
        water: {
          100: "#d7f4f9",
          200: "#a5e6f0",
          300: "#74d3e3",
          400: "#45b8cd",
          500: "#2b93ab",
          600: "#1f7188",
          700: "#1a5668",
        },
        sand: {
          100: "#fff8e7",
          200: "#f8eccd",
          300: "#efd9ab",
          400: "#e3c184",
          500: "#cfa55f",
        },
        wood: {
          400: "#a8724c",
          500: "#8a5a3b",
          600: "#6b4429",
          700: "#4d2f1c",
        },
        coral: { 400: "#f79a76", 500: "#ef7d5b", 600: "#d45f3c" },
        leaf: { 300: "#a8db95", 400: "#7cbf6a", 500: "#58a04c", 600: "#3f7a37" },
        gold: { 300: "#ffe08a", 400: "#f7cf62", 500: "#e2b13c", 600: "#b98a22" },
        rune: { 300: "#c7b6f5", 400: "#a58ae8", 500: "#8a6bd9", 600: "#6d4fbc" },
        cream: "#fdf6e3",
        stone: { 500: "#7b8794", 600: "#5c6773" },
      },
      fontFamily: {
        display: ['"Pixelify Sans"', "ui-rounded", "system-ui", "sans-serif"],
        body: ['"Nunito"', "ui-sans-serif", "system-ui", "sans-serif"],
        pixel: ['"VT323"', '"Pixelify Sans"', "monospace"],
      },
      boxShadow: {
        pixel: "0 4px 0 0 rgba(8, 22, 29, 0.55)",
        "pixel-sm": "0 2px 0 0 rgba(8, 22, 29, 0.55)",
        "pixel-inset": "inset 0 2px 0 0 rgba(255,255,255,0.16), inset 0 -3px 0 0 rgba(0,0,0,0.28)",
        glow: "0 0 0 2px rgba(247,207,98,0.5), 0 0 24px rgba(247,207,98,0.25)",
      },
      borderRadius: {
        pixel: "3px",
      },
      keyframes: {
        bob: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0) rotate(-1deg)" },
          "50%": { transform: "translateY(-10px) rotate(1deg)" },
        },
        wave: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        sparkle: {
          "0%, 100%": { opacity: "0.25", transform: "scale(0.9)" },
          "50%": { opacity: "1", transform: "scale(1.1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        bob: "bob 3.2s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        wave: "wave 14s linear infinite",
        sparkle: "sparkle 2.4s ease-in-out infinite",
        shimmer: "shimmer 3s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
