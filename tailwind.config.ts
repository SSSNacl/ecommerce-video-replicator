import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "var(--bg)",
        surface: "var(--bg-elevated)",
        muted: "var(--bg-muted)",
        ink: "var(--fg)",
        "ink-muted": "var(--fg-muted)",
        accent: "var(--accent)",
        border: "var(--border)",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        sans: ["var(--font-body)"],
      },
      boxShadow: {
        soft: "var(--shadow-sm)",
        panel: "var(--shadow-md)",
        lift: "var(--shadow-lg)",
      },
      borderRadius: {
        remake: "var(--radius)",
      },
      maxWidth: {
        workspace: "68rem",
        marketing: "72rem",
      },
    },
  },
  plugins: [],
} satisfies Config;
