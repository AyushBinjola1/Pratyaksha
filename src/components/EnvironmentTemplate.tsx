import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Building, Car, Trees, Warehouse, MapPin, Plus, GripVertical } from "lucide-react";

export interface EnvironmentAnchor {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
}

export interface EnvironmentConfig {
  preset: string;
  anchors: EnvironmentAnchor[];
}

const presets = [
  { id: "small-room", label: "Small Room", icon: Building, description: "Office, bedroom, bathroom" },
  { id: "vehicle", label: "Vehicle", icon: Car, description: "Car, bus, train compartment" },
  { id: "apartment", label: "Apartment", icon: Building, description: "Multi-room residential unit" },
  { id: "street", label: "Open Street", icon: MapPin, description: "Roadway, alley, exposed corridor" },
  { id: "open-ground", label: "Open Ground", icon: Trees, description: "Park, field, parking lot" },
  { id: "large-hall", label: "Large Hall", icon: Warehouse, description: "Warehouse, auditorium, station" },
];

const presetAnchors: Record<string, string[]> = {
  "small-room": ["Main Door", "Window", "Desk/Table", "Drawer", "Table Fan", "Bed"],
  "vehicle": ["Driver Seat", "Passenger Seat", "Rear Seat", "Dashboard", "Side Door"],
  "apartment": ["Main Entrance", "Kitchen", "Bedroom", "Bathroom", "Living Area"],
  "street": ["Street Light", "Intersection", "Building Wall", "Parked Vehicle"],
  "open-ground": ["Center Point", "Boundary Edge", "Tree/Post", "Pathway"],
  "large-hall": ["Main Entrance", "Stage/Platform", "Seating Area", "Exit Door", "Pillar"],
};

interface Props {
  onSelect: (config: EnvironmentConfig) => void;
  onSkip: () => void;
}

export default function EnvironmentTemplate({ onSelect, onSkip }: Props) {
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [anchors, setAnchors] = useState<EnvironmentAnchor[]>([]);
  const [customAnchor, setCustomAnchor] = useState("");

  const handlePresetSelect = (presetId: string) => {
    setSelectedPreset(presetId);
    const defaults = presetAnchors[presetId] || [];
    setAnchors(defaults.map((label, i) => ({
      id: crypto.randomUUID(),
      label,
      x: 20 + (i % 3) * 30,
      y: 20 + Math.floor(i / 3) * 30,
      z: 50,
    })));
  };

  const handleAddAnchor = () => {
    if (!customAnchor.trim()) return;
    setAnchors((prev) => [...prev, {
      id: crypto.randomUUID(),
      label: customAnchor.trim(),
      x: 50,
      y: 50,
      z: 50,
    }]);
    setCustomAnchor("");
  };

  const handleRemoveAnchor = (id: string) => {
    setAnchors((prev) => prev.filter((a) => a.id !== id));
  };

  const handleConfirm = () => {
    if (!selectedPreset) return;
    onSelect({ preset: selectedPreset, anchors });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        className="w-full max-w-2xl rounded-xl border border-border bg-card p-6 shadow-2xl max-h-[80vh] overflow-auto"
      >
        <h2 className="text-lg font-semibold mb-1">Incident Stage Selection</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Select a contextual stage, then initialize the static anchors that define the forensic baseline.
        </p>

        {/* Preset grid */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {presets.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.id}
                onClick={() => handlePresetSelect(p.id)}
                className={`flex flex-col items-center gap-2 rounded-lg border p-3 transition-all ${
                  selectedPreset === p.id
                    ? "border-primary bg-primary/10 glow-teal"
                    : "border-border hover:border-primary/30"
                }`}
              >
                <Icon className={`h-6 w-6 ${selectedPreset === p.id ? "text-primary" : "text-muted-foreground"}`} />
                <span className="text-xs font-medium">{p.label}</span>
                <span className="text-[9px] text-muted-foreground">{p.description}</span>
              </button>
            );
          })}
        </div>

        {/* Anchor placement */}
        <AnimatePresence>
          {selectedPreset && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3 overflow-hidden"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-xs tracking-wider text-muted-foreground">
                  STATIC ANCHORS — {presets.find((p) => p.id === selectedPreset)?.label?.toUpperCase()}
                </h3>
                <span className="font-mono text-[9px] text-muted-foreground">{anchors.length} anchors</span>
              </div>

              <div className="space-y-1.5">
                {anchors.map((anchor) => (
                  <div
                    key={anchor.id}
                    className="flex items-center gap-2 rounded border border-border bg-secondary/20 px-3 py-1.5"
                  >
                    <GripVertical className="h-3 w-3 text-muted-foreground" />
                    <MapPin className="h-3 w-3 text-primary" />
                    <span className="flex-1 text-xs">{anchor.label}</span>
                    <span className="font-mono text-[9px] text-muted-foreground">
                      ({anchor.x}, {anchor.y})
                    </span>
                    <button
                      onClick={() => handleRemoveAnchor(anchor.id)}
                      className="text-muted-foreground hover:text-destructive text-xs"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={customAnchor}
                  onChange={(e) => setCustomAnchor(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddAnchor()}
                  placeholder="Add custom anchor (e.g., Staircase)"
                  className="flex-1 rounded border border-border bg-secondary/30 px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
                <button
                  onClick={handleAddAnchor}
                  disabled={!customAnchor.trim()}
                  className="rounded bg-primary/10 border border-primary/30 px-3 py-1.5 text-primary text-xs hover:bg-primary/20 disabled:opacity-40"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Actions */}
        <div className="flex gap-2 mt-5">
          <button
            onClick={onSkip}
            className="flex-1 rounded border border-border py-2 text-sm text-muted-foreground hover:bg-secondary/50 transition-colors"
          >
            Skip (No Stage)
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedPreset}
            className="flex-1 rounded bg-primary py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            Initialize Stage
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
