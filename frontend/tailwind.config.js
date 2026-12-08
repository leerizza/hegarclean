/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" }, screens: { "2xl": "1280px" } },
    extend: {
      colors: {
        brand: { DEFAULT: "#0F52BA", dark: "#0C4195", light: "#E8F0FB", sky: "#0EA5E9" },
        ink: { DEFAULT: "#0F172A", muted: "#475569" },
        wa: { DEFAULT: "#25D366", dark: "#128C4A" },
      },
      fontFamily: {
        heading: ["var(--font-heading)", "system-ui", "sans-serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
