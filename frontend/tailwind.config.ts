import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "-apple-system", "sans-serif"],
        mono: ["var(--font-mono)", "Courier New", "monospace"],
      },
      colors: {
        bg: {
          primary: "#080A0E",
          secondary: "#0D1017",
          card: "#111520",
          elevated: "#1A2234",
        },
        accent: {
          green: "#00D68F",
          red: "#FF3B5C",
          blue: "#4A9EFF",
          gold: "#FFB800",
          purple: "#A855F7",
        },
        nse: {
          green: "#00D68F",
          red: "#FF3B5C",
        }
      },
      animation: {
        "ticker": "ticker-scroll 40s linear infinite",
        "pulse-slow": "pulse 3s ease-in-out infinite",
        "fade-in": "fadeIn 0.3s ease-out",
        "slide-up": "slideUp 0.4s ease-out",
        "slide-right": "slideRight 0.4s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideRight: {
          "0%": { opacity: "0", transform: "translateX(-16px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
      },
      boxShadow: {
        card: "0 4px 24px rgba(0, 0, 0, 0.4)",
        "glow-green": "0 0 20px rgba(0, 214, 143, 0.3)",
        "glow-red": "0 0 20px rgba(255, 59, 92, 0.3)",
        "glow-blue": "0 0 20px rgba(74, 158, 255, 0.3)",
      },
      borderColor: {
        DEFAULT: "rgba(255, 255, 255, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
