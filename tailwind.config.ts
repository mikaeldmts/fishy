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
        /* base 6point: quase-preto com painéis em camadas */
        void: "#050409",
        panel: "#0b0912",
        panel2: "#121020",
        line: "#241f36",
        mist: "#9b94b0",
        inksoft: "#ddd7ec",

        /* mantidos por compatibilidade — agora em versão escura */
        ink: "#f4f1ff",
        deep: "#0a0812",
        night: "#07060d",
        cream: "#f7f4ff",
        water: {
          100: "#f3eaff",
          200: "#e6d8ff",
          300: "#cfb6ff",
          400: "#b79bff",
          500: "#a78bfa",
          600: "#b9a3ff",
          700: "#d5c5ff",
        },
        sand: {
          100: "#050409",
          200: "#0b0912",
          300: "#121020",
          400: "#1a1729",
          500: "#262136",
        },
        wood: {
          400: "#c9a27e",
          500: "#a97f5c",
          600: "#d8b394",
          700: "#6b4f3a",
        },
        coral: { 300: "#ffd6e7", 400: "#ff9ec4", 500: "#ff7ab6", 600: "#ffb0d2" },
        leaf: { 300: "#c6f6d5", 400: "#86efac", 500: "#4ade80", 600: "#8bf0b8" },
        gold: { 300: "#ffe6a3", 400: "#ffd166", 500: "#f4b942", 600: "#ffd98a" },
        rune: { 300: "#ede4ff", 400: "#d0beff", 500: "#a78bfa", 600: "#cbb7ff" },
        stone: { 500: "#8b8798", 600: "#b4adc6" },

        /* acentos "fofos" */
        blush: { 300: "#ffd1e6", 400: "#ff9ecb", 500: "#ff6fb5" },
        mint: { 300: "#c9ffe8", 400: "#7df0c6", 500: "#34d9a5" },
      },
      fontFamily: {
        display: ['"Baloo 2"', "ui-rounded", "system-ui", "sans-serif"],
        body: ['"Nunito"', "ui-sans-serif", "system-ui", "sans-serif"],
        pixel: ['"VT323"', '"Baloo 2"', "monospace"],
      },
      boxShadow: {
        pixel: "0 4px 0 0 rgba(3, 2, 8, 0.55)",
        "pixel-sm": "0 2px 0 0 rgba(3, 2, 8, 0.55)",
        "pixel-inset": "inset 0 1px 0 0 rgba(255,255,255,0.1), inset 0 -3px 0 0 rgba(0,0,0,0.35)",
        glow: "0 0 0 1px rgba(167,139,250,0.4), 0 0 28px rgba(167,139,250,0.28)",
        card: "0 24px 48px -32px rgba(0,0,0,0.9)",
      },
      borderRadius: {
        pixel: "14px",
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
        aurora: {
          "0%, 100%": { transform: "translate3d(0,0,0) scale(1)", opacity: "0.55" },
          "50%": { transform: "translate3d(24px,-18px,0) scale(1.12)", opacity: "0.85" },
        },
        rise: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pop: {
          "0%": { opacity: "0", transform: "scale(0.94)" },
          "70%": { transform: "scale(1.02)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        bob: "bob 3.2s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        wave: "wave 14s linear infinite",
        sparkle: "sparkle 2.4s ease-in-out infinite",
        shimmer: "shimmer 3s linear infinite",
        aurora: "aurora 16s ease-in-out infinite",
        "aurora-slow": "aurora 24s ease-in-out infinite",
        rise: "rise 0.45s cubic-bezier(0.22, 1, 0.36, 1) both",
        pop: "pop 0.25s cubic-bezier(0.22, 1, 0.36, 1) both",
      },
    },
  },
  plugins: [],
};

export default config;
