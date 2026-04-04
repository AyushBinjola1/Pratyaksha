import { useState } from "react";
import { Clock, Plus } from "lucide-react";

const defaultAnchors = [
  "Baseline (Initial entry/Contact)",
  "Escalation (Increasing arousal)",
  "Peak Intensity (Core incident)",
  "Resolution (Scene clearing/Exit)",
  "Pre-event (Before arrival)",
  "Post-event (After departure)",
  "Unknown / Cannot place",
];

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export default function TemporalAnchorSelect({ value, onChange }: Props) {
  const [customAnchors, setCustomAnchors] = useState<string[]>([]);
  const [showCustom, setShowCustom] = useState(false);
  const [customText, setCustomText] = useState("");

  const allAnchors = [...defaultAnchors, ...customAnchors];

  const handleAddCustom = () => {
    if (!customText.trim()) return;
    const newAnchor = customText.trim();
    setCustomAnchors((prev) => [...prev, newAnchor]);
    onChange(newAnchor);
    setCustomText("");
    setShowCustom(false);
  };

  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
        <Clock className="h-3 w-3 text-primary" />
        FUNCTIONAL TEMPORAL MILESTONE
      </label>
      <select
        value={value}
        onChange={(e) => {
          if (e.target.value === "__custom__") {
            setShowCustom(true);
          } else {
            onChange(e.target.value);
          }
        }}
        className="w-full rounded border border-border bg-secondary/30 px-2 py-1.5 font-mono text-[11px] text-foreground focus:border-primary focus:outline-none"
      >
        <option value="">Select milestone...</option>
        {allAnchors.map((a) => (
          <option key={a} value={a}>{a}</option>
        ))}
        <option value="__custom__">+ Add custom event...</option>
      </select>

      {showCustom && (
        <div className="flex gap-1.5 mt-1">
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddCustom()}
            placeholder="e.g., After the phone call"
            className="flex-1 rounded border border-border bg-secondary/30 px-2 py-1 font-mono text-[11px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            autoFocus
          />
          <button
            onClick={handleAddCustom}
            disabled={!customText.trim()}
            className="rounded bg-primary px-2 py-1 text-primary-foreground disabled:opacity-40"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      )}

      <p className="text-[8px] text-muted-foreground">
        Exact time is not required. Place this sensation relative to the incident progression.
      </p>
    </div>
  );
}
