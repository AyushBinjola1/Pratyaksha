import { motion } from "framer-motion";

interface StabilityGaugeProps {
  value: number; // 0–100
  size?: number;
  strokeWidth?: number;
  label?: string;
  showValue?: boolean;
  className?: string;
}

function getColor(value: number): string {
  if (value >= 80) return "#00E5C0";
  if (value >= 55) return "#FFB03B";
  return "#FF5C5C";
}

export function StabilityGauge({
  value,
  size = 56,
  strokeWidth = 4,
  label = "STABILITY",
  showValue = true,
  className = "",
}: StabilityGaugeProps) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const arcLength = circ * 0.75; // 270° arc
  const arcOffset = circ * 0.125; // start at 225deg (bottom-left)
  const fill = arcLength * (1 - value / 100);
  const color = getColor(value);

  return (
    <div className={`flex flex-col items-center gap-1 ${className}`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circ - arcLength}`}
            strokeDashoffset={-arcOffset}
            style={{ transform: "rotate(135deg)", transformOrigin: "center" }}
          />
          {/* Fill */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circ - arcLength}`}
            strokeDashoffset={-arcOffset}
            style={{ transform: "rotate(135deg)", transformOrigin: "center", filter: `drop-shadow(0 0 4px ${color}88)` }}
            initial={{ strokeDashoffset: arcLength - arcOffset }}
            animate={{ strokeDashoffset: fill - arcOffset }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
        {showValue && (
          <div
            className="absolute inset-0 flex items-center justify-center font-mono font-bold"
            style={{ fontSize: size * 0.22, color }}
          >
            {Math.round(value)}
          </div>
        )}
      </div>
      {label && (
        <span className="label-overhead" style={{ fontSize: 9 }}>
          {label}
        </span>
      )}
    </div>
  );
}
