/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17201b",
        canvas: "#f7f8f5",
        panel: "#ffffff",
        line: "#e7ebe5",
        brand: {
          50: "#eff8f3",
          100: "#dcefe3",
          500: "#3c8762",
          600: "#2f7050",
          700: "#275c43"
        }
      },
      boxShadow: {
        card: "0 1px 2px rgba(23,32,27,.04), 0 8px 24px rgba(23,32,27,.04)"
      }
    }
  },
  plugins: []
};
