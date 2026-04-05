import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        display: ['Space Grotesk', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        /* ── Pratyaksha-Net Courtroom Console Tokens ── */
        "p-bg":      "#0B0F14",
        "p-panel":   "#121821",
        "p-elevated":"#161C24",
        "p-accent":  "#00E5C0",
        "p-space":   "#7AA2FF",
        "p-alert":   "#FF5C5C",
        "p-amber":   "#FFB03B",
        "p-text":    "#E6EDF3",
        "p-mute":    "rgba(139,152,165,0.9)",

        /* ── Shadcn HSL tokens ── */
        border: "hsl(var(--border))",
        input:  "hsl(var(--input))",
        ring:   "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT:    "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT:    "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT:    "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT:    "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT:    "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT:    "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT:    "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT:              "hsl(var(--sidebar-background))",
          foreground:           "hsl(var(--sidebar-foreground))",
          primary:              "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent:               "hsl(var(--sidebar-accent))",
          "accent-foreground":  "hsl(var(--sidebar-accent-foreground))",
          border:               "hsl(var(--sidebar-border))",
          ring:                 "hsl(var(--sidebar-ring))",
        },
        navy: {
          deep: "hsl(var(--navy-deep))",
          mid:  "hsl(var(--navy-mid))",
        },
        teal: {
          glow: "hsl(var(--teal-glow))",
          dim:  "hsl(var(--teal-dim))",
        },
        slate: {
          cool: "hsl(var(--slate-cool))",
        },
        evidence: {
          warning:   "hsl(var(--warning-amber))",
          success:   "hsl(var(--success-emerald))",
          fragile:   "hsl(var(--fragile-rose))",
          resonance: "hsl(var(--resonance-high))",
          low:       "hsl(var(--resonance-low))",
          spectral:  "hsl(var(--spectral-variance))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        glass:      "inset 0 1px 0 0 rgba(255,255,255,0.04), 0 4px 24px rgba(0,0,0,0.4)",
        "glow-teal": "0 0 20px rgba(0,229,192,0.2), 0 0 60px rgba(0,229,192,0.06)",
        "glow-teal-strong": "0 0 32px rgba(0,229,192,0.35), 0 0 80px rgba(0,229,192,0.12)",
        "glow-indigo": "0 0 20px rgba(122,162,255,0.25)",
        "glow-alert":  "0 0 20px rgba(255,92,92,0.35)",
        "glow-amber":  "0 0 16px rgba(255,176,59,0.25)",
        "inner-highlight": "inset 0 1px 0 0 rgba(255,255,255,0.05)",
      },
      backgroundImage: {
        "grid-lines": "linear-gradient(rgba(30,39,51,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(30,39,51,0.6) 1px, transparent 1px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to:   { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to:   { height: "0" },
        },
        /* Existing keyframes */
        "pulse-teal": {
          "0%, 100%": { opacity: "1" },
          "50%":      { opacity: "0.4" },
        },
        "bilateral-pulse": {
          "0%":   { transform: "scale(1)", opacity: "0.6" },
          "50%":  { transform: "scale(1.15)", opacity: "1" },
          "100%": { transform: "scale(1)", opacity: "0.6" },
        },
        "hash-scroll": {
          "0%":   { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        "glow-breathe": {
          "0%, 100%": { boxShadow: "0 0 15px rgba(0,229,192,0.08)" },
          "50%":      { boxShadow: "0 0 32px rgba(0,229,192,0.22)" },
        },
        "node-appear": {
          "0%":   { transform: "scale(0)", opacity: "0" },
          "70%":  { transform: "scale(1.1)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "branch-grow": {
          "0%":   { strokeDashoffset: "100" },
          "100%": { strokeDashoffset: "0" },
        },
        /* New Courtroom Console keyframes */
        "float-y": {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%":      { transform: "translateY(-6px)" },
        },
        "badge-pulse": {
          "0%, 100%": { boxShadow: "0 0 6px rgba(0,229,192,0.15)" },
          "50%":      { boxShadow: "0 0 16px rgba(0,229,192,0.4)" },
        },
        "sweep-in": {
          "0%":   { strokeDashoffset: "251" },
          "100%": { strokeDashoffset: "0" },
        },
        "shake": {
          "0%, 100%": { transform: "translateX(0)" },
          "20%":      { transform: "translateX(-4px)" },
          "40%":      { transform: "translateX(4px)" },
          "60%":      { transform: "translateX(-3px)" },
          "80%":      { transform: "translateX(3px)" },
        },
        "workflow-dot": {
          "0%, 100%": { opacity: "0.4", transform: "scale(1)" },
          "50%":      { opacity: "1",   transform: "scale(1.4)" },
        },
        "scan-line": {
          "0%":   { transform: "translateY(0%)" },
          "100%": { transform: "translateY(100%)" },
        },
        "fade-up": {
          "0%":   { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in-right": {
          "0%":   { opacity: "0", transform: "translateX(24px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up":   "accordion-up 0.2s ease-out",
        "pulse-teal":   "pulse-teal 2s cubic-bezier(0.4,0,0.6,1) infinite",
        "bilateral-pulse": "bilateral-pulse 1.5s ease-in-out infinite",
        "hash-scroll":  "hash-scroll 20s linear infinite",
        "glow-breathe": "glow-breathe 3s ease-in-out infinite",
        "node-appear":  "node-appear 0.5s ease-out forwards",
        "branch-grow":  "branch-grow 0.8s ease-out forwards",
        "float-y":      "float-y 3s ease-in-out infinite",
        "badge-pulse":  "badge-pulse 2.5s ease-in-out infinite",
        "sweep-in":     "sweep-in 0.8s cubic-bezier(0.16,1,0.3,1) forwards",
        "shake":        "shake 0.5s ease-in-out",
        "workflow-dot": "workflow-dot 1.6s ease-in-out infinite",
        "scan-line":    "scan-line 3s linear infinite",
        "fade-up":      "fade-up 0.3s ease-out forwards",
        "slide-in-right": "slide-in-right 0.25s ease-out forwards",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
