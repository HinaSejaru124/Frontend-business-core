import type { Config } from "tailwindcss";

/** Couleur définie dans globals.css, une valeur en clair et une en sombre. */
const v = (nom: string) => `rgb(var(--${nom}) / <alpha-value>)`;

/** Mêmes couleurs, mêmes arrondis et même police que le site BusinessBook. */
const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    borderRadius: {
      none: "0",
      sm: "4px",
      DEFAULT: "6px",
      md: "6px",
      lg: "8px",
      xl: "12px",
      "2xl": "16px",
      "3xl": "16px",
      full: "9999px",
    },
    extend: {
      colors: {
        canvas: v("canvas"), // fond de page
        surface: v("surface"), // fond de carte
        subtle: v("subtle"), // fond discret
        tint: v("tint"), // fond bleuté, élément choisi
        accent: v("accent"), // texte sur ce fond
        ink: v("ink"), // titres
        body: v("body"), // texte
        muted: v("muted"), // texte secondaire
        line: v("line"), // bordures
        brand: { DEFAULT: "#2563EB", hover: "#1D4ED8" },
        ok: { DEFAULT: "#059669", strong: "#047857", tint: v("ok-tint") },
        danger: { DEFAULT: "#C21F1F", strong: "#991B1B" },
        warn: { DEFAULT: v("warn"), tint: v("warn-tint") },
        night: "#0F172A", // toujours sombre : code et voile derrière une fenêtre
      },
      fontFamily: {
        display: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      maxWidth: { container: "1200px" },
      boxShadow: { pop: "0 8px 28px rgba(15,23,42,.14)" },
      keyframes: {
        "fade-up": { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "translateY(0)" } },
      },
      animation: { "fade-up": "fade-up .25s ease-out both" },
    },
  },
  plugins: [],
};

export default config;
