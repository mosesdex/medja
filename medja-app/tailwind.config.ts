import type { Config } from "tailwindcss";

/** Tokens: docs/design/medja-design-system.md (shared with medja-native/src/lib/theme.ts). */
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#2563EB", dark: "#1D4ED8", soft: "#EFF6FF" },
        // accent / amber are dark enough for small text on white (≥4.5:1).
        accent: { DEFAULT: "#047857", soft: "#ECFDF5" },
        ink: "#0F172A",
        muted: { DEFAULT: "#64748B", bg: "#F1F5F9" },
        line: "#E2E8F0",
        danger: { DEFAULT: "#DC2626", soft: "#FEF2F2" },
        amber: { DEFAULT: "#B45309", soft: "#FFFBEB" },
        violet: { DEFAULT: "#7C3AED", soft: "#F5F3FF" },
        page: "#F8FAFC",
      },
      fontFamily: {
        // One family (product register). `display` stays as an alias so headings keep their weight classes.
        display: ["var(--font-sans)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      fontSize: {
        // 12px floor, for one-word status text only; everything users read is ≥13px.
        "2xs": ["12px", { lineHeight: "16px" }],
      },
      borderRadius: { xl: "12px", "2xl": "16px" },
      boxShadow: {
        // Only floating things get shadows (menus, toasts, sticky bars).
        float: "0 8px 24px rgba(15,23,42,.12), 0 2px 6px rgba(15,23,42,.06)",
        card: "none",
      },
    },
  },
  plugins: [],
} satisfies Config;
