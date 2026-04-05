interface CaseMetricCardProps {
  label: string;
  value: string | number;
  bar?: { fill: number; max?: number }; // 0–100
  mono?: boolean;
  color?: "teal" | "amber" | "red" | "mute";
  className?: string;
}

const COLOR_MAP = {
  teal:  { text: "#00E5C0", bar: "#00E5C0", glow: "rgba(0,229,192,0.25)" },
  amber: { text: "#FFB03B", bar: "#FFB03B", glow: "rgba(255,176,59,0.2)" },
  red:   { text: "#FF5C5C", bar: "#FF5C5C", glow: "rgba(255,92,92,0.2)" },
  mute:  { text: "rgba(139,152,165,0.85)", bar: "rgba(139,152,165,0.3)", glow: "transparent" },
};

export function CaseMetricCard({ label, value, bar, mono = true, color = "mute", className = "" }: CaseMetricCardProps) {
  const colors = COLOR_MAP[color];
  const fill = bar ? Math.min(100, Math.max(0, bar.fill)) : 0;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <span className="label-overhead">{label}</span>
      <span
        className="font-bold leading-none"
        style={{
          fontFamily: mono ? "var(--font-mono)" : "var(--font-display)",
          fontSize: 18,
          color: colors.text,
        }}
      >
        {value}
      </span>
      {bar && (
        <div className="stability-bar-track h-1" style={{ width: "100%", maxWidth: 120 }}>
          <div
            className="stability-bar-fill"
            style={{
              width: `${fill}%`,
              background: `linear-gradient(90deg, ${colors.bar}, ${colors.bar}cc)`,
              boxShadow: `0 0 6px ${colors.glow}`,
            }}
          />
        </div>
      )}
    </div>
  );
}
