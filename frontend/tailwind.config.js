/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dark: {
          bg: "#0B0F19",      // Deep void navy
          card: "#111827",    // Sleek charcoal card
          border: "#1F2937",  // Muted border
          text: "#F3F4F6",    // Soft white
          muted: "#9CA3AF"    // Medium gray
        },
        risk: {
          1: "#10B981",       // Low: Emerald
          2: "#3B82F6",       // Moderate: Blue
          3: "#F59E0B",       // Chronic: Amber
          4: "#F97316",       // Severe: Orange
          5: "#EF4444"        // Critical: Red
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
