/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1.25rem", sm: "1.5rem", lg: "2rem" }, screens: { "2xl": "1200px" } },
    extend: {
      colors: {
        // Taken from the Hegar Clean logo (#216D93), not a framework default.
        brand: { DEFAULT: "#216D93", dark: "#18536F", light: "#E7F0F4", sky: "#3B8DB5" },
        ink: { DEFAULT: "#16242C", muted: "#4E5D65" },
        paper: { DEFAULT: "#F5F3EE", dark: "#EBE7DE" },
        line: { DEFAULT: "#DDD8CD", strong: "#B9B2A4" },
        wa: { DEFAULT: "#25D366", dark: "#0E7038", darker: "#0B5E30" },
      },
      fontFamily: {
        heading: ["var(--font-body)", "system-ui", "sans-serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      borderRadius: { DEFAULT: "6px" },
    },
  },
  plugins: [],
};
