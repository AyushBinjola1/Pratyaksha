import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Edit2, MapPin, Lock, Trash2, Clock, CheckCircle, X } from "lucide-react";

export interface TranscriptEntry {
  id: string;
  timestamp: string;
  text: string;
  anchorLabel?: string;
  sealed?: boolean;
  confidence?: "high" | "partial" | "contradiction";
}

interface TranscriptPanelProps {
  entries: TranscriptEntry[];
  selectedId?: string;
  sessionDuration?: string;
  onSelect?: (id: string) => void;
  onSeal?: (id: string) => void;
  onEdit?: (id: string, text: string) => void;
  onDelete?: (id: string) => void;
  onAnchor?: (id: string, label: string) => void;
}

const CONF_COLORS = {
  high: "#00E5C0",
  partial: "#FFB03B",
  contradiction: "#FF5C5C",
};

function WaveformBar({ confidence }: { confidence?: string }) {
  const bars = Array.from({ length: 18 }, (_, i) => {
    const h = 3 + Math.sin(i * 1.3) * 5 + Math.random() * 4;
    return Math.max(3, Math.round(h));
  });
  const color =
    confidence === "high"
      ? "#00E5C0"
      : confidence === "contradiction"
      ? "#FF5C5C"
      : "#FFB03B";

  return (
    <div className="flex items-end gap-[2px] h-4">
      {bars.map((h, i) => (
        <div
          key={i}
          style={{ width: 2, height: h, background: color, opacity: 0.6, borderRadius: 1 }}
        />
      ))}
    </div>
  );
}

export function TranscriptPanel({
  entries,
  selectedId,
  sessionDuration,
  onSelect,
  onSeal,
  onEdit,
  onDelete,
  onAnchor,
}: TranscriptPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const textRef = useRef<HTMLTextAreaElement>(null);

  const startEdit = (entry: TranscriptEntry) => {
    setEditingId(entry.id);
    setEditText(entry.text);
    setTimeout(() => textRef.current?.focus(), 50);
  };

  const commitEdit = (id: string) => {
    onEdit?.(id, editText);
    setEditingId(null);
  };

  return (
    <div className="flex flex-col h-full glass-panel rounded-xl overflow-hidden">
      {/* Sticky header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b"
        style={{ borderColor: "var(--border-subtle)", background: "rgba(11,15,20,0.6)" }}
      >
        <div>
          <div className="font-display font-semibold text-sm text-p-text">
            Transcript Feed
          </div>
          <div className="label-overhead mt-0.5">
            {entries.length} fragments
            {sessionDuration && ` • ${sessionDuration}`}
          </div>
        </div>
        <div className="flex items-center gap-1 h-1.5 w-16">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="flex-1 rounded-full animate-pulse-teal"
              style={{
                height: "100%",
                background: i < 3 ? "#00E5C0" : "rgba(255,255,255,0.08)",
                animationDelay: `${i * 0.2}s`,
              }}
            />
          ))}
        </div>
      </div>

      {/* Entries */}
      <div className="flex-1 overflow-y-auto scrollbar-thin space-y-2 p-3">
        <AnimatePresence initial={false}>
          {entries.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-16 text-center"
            >
              <Clock className="h-8 w-8 text-muted-foreground opacity-30 mb-3" />
              <p className="text-xs text-muted-foreground">
                No fragments recorded yet
              </p>
              <p className="text-[10px] text-muted-foreground opacity-60 mt-1">
                Begin somatic ingestion to capture testimony
              </p>
            </motion.div>
          )}

          {entries.map((entry) => {
            const isSelected = selectedId === entry.id;
            const isEditing = editingId === entry.id;
            const confColor =
              CONF_COLORS[entry.confidence ?? "partial"];

            return (
              <motion.div
                key={entry.id}
                layout
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
                onClick={() => !isEditing && onSelect?.(entry.id)}
                className="rounded-lg p-3 cursor-pointer transition-all duration-200"
                style={{
                  background: isSelected
                    ? "rgba(0,229,192,0.06)"
                    : "rgba(255,255,255,0.025)",
                  border: `1px solid ${
                    isSelected
                      ? "rgba(0,229,192,0.25)"
                      : "rgba(255,255,255,0.05)"
                  }`,
                  boxShadow: isSelected
                    ? "0 0 12px rgba(0,229,192,0.08)"
                    : "none",
                }}
              >
                {/* Top row: timestamp + waveform + seal badge */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="font-mono text-[10px]"
                      style={{ color: confColor }}
                    >
                      {entry.timestamp}
                    </span>
                    <WaveformBar confidence={entry.confidence} />
                  </div>
                  {entry.sealed && (
                    <div className="flex items-center gap-1 px-1.5 py-0.5 rounded"
                      style={{ background: "rgba(0,229,192,0.08)", border: "1px solid rgba(0,229,192,0.2)" }}>
                      <CheckCircle className="h-2.5 w-2.5" style={{ color: "#00E5C0" }} />
                      <span className="font-mono text-[9px]" style={{ color: "#00E5C0" }}>SEALED</span>
                    </div>
                  )}
                </div>

                {/* Text / edit area */}
                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      ref={textRef}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full rounded bg-transparent text-xs text-p-text resize-none focus:outline-none"
                      style={{
                        border: "1px solid rgba(0,229,192,0.3)",
                        padding: "6px 8px",
                        background: "rgba(0,229,192,0.04)",
                        minHeight: 60,
                      }}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => commitEdit(entry.id)}
                        className="flex-1 btn-secondary text-[11px] py-1"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="btn-ghost text-[11px] py-1 px-2"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-p-text leading-relaxed mb-2 line-clamp-3">
                    {entry.text}
                  </p>
                )}

                {/* Anchor label */}
                {entry.anchorLabel && !isEditing && (
                  <div className="flex items-center gap-1 mb-2">
                    <MapPin className="h-2.5 w-2.5" style={{ color: "#7AA2FF" }} />
                    <span className="font-mono text-[9px]" style={{ color: "#7AA2FF" }}>
                      {entry.anchorLabel}
                    </span>
                  </div>
                )}

                {/* Action row */}
                {!isEditing && (
                  <div className="flex items-center gap-1 mt-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAnchor?.(entry.id, "Location");
                      }}
                      className="flex items-center gap-1 rounded px-2 py-0.5 text-[10px] transition-colors"
                      style={{
                        color: "rgba(139,152,165,0.7)",
                        background: "transparent",
                        border: "1px solid rgba(255,255,255,0.06)",
                      }}
                      title="Anchor location"
                    >
                      <MapPin className="h-2.5 w-2.5" />
                      Anchor
                    </button>
                    {!entry.sealed && (
                      <>
                        <button
                          onClick={(e) => { e.stopPropagation(); startEdit(entry); }}
                          className="flex items-center gap-1 rounded px-2 py-0.5 text-[10px]"
                          style={{ color: "rgba(139,152,165,0.7)", border: "1px solid rgba(255,255,255,0.06)" }}
                          title="Edit text"
                        >
                          <Edit2 className="h-2.5 w-2.5" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); onSeal?.(entry.id); }}
                          className="flex items-center gap-1 rounded px-2 py-0.5 text-[10px]"
                          style={{ color: "#00E5C0", border: "1px solid rgba(0,229,192,0.2)", background: "rgba(0,229,192,0.06)" }}
                          title="Seal & persist"
                        >
                          <Lock className="h-2.5 w-2.5" />
                          Seal
                        </button>
                      </>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); onDelete?.(entry.id); }}
                      className="ml-auto flex items-center gap-1 rounded px-2 py-0.5 text-[10px]"
                      style={{ color: "rgba(255,92,92,0.6)", border: "1px solid rgba(255,92,92,0.15)" }}
                      title="Delete"
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
