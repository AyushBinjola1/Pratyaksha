import { useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Clock, Users, ArrowRight, AlertCircle } from "lucide-react";

interface ScaffoldData {
  dateFrom: string;
  dateTo: string;
  place: string;
  actorCount: number;
  incidentType: string;
}

interface Props {
  onComplete: (data: ScaffoldData) => void;
  onSkip: () => void;
}

const placeCategories = [
  "Residential - Apartment",
  "Residential - House",
  "Commercial - Office",
  "Commercial - Hotel/Lodge",
  "Vehicle Interior",
  "Public - Street/Road",
  "Public - Park/Open Space",
  "Public - Transport",
  "Educational Institution",
  "Industrial Site",
  "Government / Institutional",
  "Other",
];

const incidentTypes = [
  "Physical Conflict / Crime",
  "Accident / Industrial Disaster",
  "Kidnapping / Trafficking",
  "State / Institutional Violence",
  "Domestic Incident",
  "Workplace Incident",
  "Other High-Intensity Incident",
];

export default function ContextualScaffolding({ onComplete, onSkip }: Props) {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [place, setPlace] = useState("");
  const [actorCount, setActorCount] = useState(1);
  const [incidentType, setIncidentType] = useState("");

  const canProceed = dateFrom && place && incidentType;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-40 flex items-center justify-center bg-background/95 backdrop-blur-sm"
    >
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="max-w-lg w-full mx-4 rounded-xl border border-border bg-card p-6 space-y-5"
      >
        <div className="text-center">
          <h2 className="text-lg font-semibold mb-1">Pre-Session Scaffolding</h2>
          <p className="text-xs text-muted-foreground">
            Establishing the Alleged Event Frame. This metadata anchors all sensory fragments to a real-world context.
          </p>
        </div>

        {/* Incident Type */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <AlertCircle className="h-3.5 w-3.5 text-primary" />
            INCIDENT TYPE
          </label>
          <select
            value={incidentType}
            onChange={(e) => setIncidentType(e.target.value)}
            className="w-full rounded border border-border bg-secondary/30 px-3 py-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
          >
            <option value="">Select incident type...</option>
            {incidentTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {/* Date/Time Band */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5 text-primary" />
            DATE / TIME BAND
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[10px] text-muted-foreground">From</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded border border-border bg-secondary/30 px-3 py-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <span className="text-[10px] text-muted-foreground">To (optional)</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded border border-border bg-secondary/30 px-3 py-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Place Category */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            PLACE CATEGORY
          </label>
          <select
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            className="w-full rounded border border-border bg-secondary/30 px-3 py-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
          >
            <option value="">Select place type...</option>
            {placeCategories.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        {/* Actor Count */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <Users className="h-3.5 w-3.5 text-primary" />
            INDIVIDUAL COUNT
          </label>
          <div className="flex items-center gap-3">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                onClick={() => setActorCount(n)}
                className={`rounded-lg border px-4 py-2 font-mono text-xs transition-colors ${
                  actorCount === n
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-secondary/30 text-muted-foreground hover:bg-secondary/50"
                }`}
              >
                {n} {n === 3 ? "+" : ""}
              </button>
            ))}
            <span className="text-[10px] text-muted-foreground">Unknown Individual(s)</span>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={onSkip}
            className="flex-1 rounded border border-border py-2.5 font-mono text-xs text-muted-foreground hover:bg-secondary/30 transition-colors"
          >
            Skip
          </button>
          <button
            onClick={() => canProceed && onComplete({ dateFrom, dateTo, place, actorCount, incidentType })}
            disabled={!canProceed}
            className="flex-1 flex items-center justify-center gap-2 rounded bg-primary py-2.5 font-mono text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-40"
          >
            Anchor Context <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="text-center text-[9px] text-muted-foreground">
          This metadata is encrypted and used only to anchor sensory fragments to a verifiable event frame.
        </p>
      </motion.div>
    </motion.div>
  );
}
