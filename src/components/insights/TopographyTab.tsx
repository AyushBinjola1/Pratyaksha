import { useMemo } from "react";
import { motion } from "framer-motion";
import type { Fragment, ClientSession } from "@/contexts/ClientContext";
import type { FeatureMatrixOutput } from "@/lib/featureMatrix";

interface Props {
  fragments: Fragment[];
  sessions: ClientSession[];
  matrix: FeatureMatrixOutput | null;
  rcwNodes: { label: string; type: string; sessions: number[]; resonance: number; variance: boolean }[];
}

const GRID = 10;
const CATEGORIES = ["spatial", "temporal", "somatic", "linguistic", "systemic", "relational"];
const CAT_LABELS: Record<string, string> = {
  spatial: "Spatial", temporal: "Temporal", somatic: "Somatic",
  linguistic: "Linguistic", systemic: "Systemic", relational: "Relational",
};

export default function TopographyTab({ fragments, sessions, matrix, rcwNodes }: Props) {
  // Build a heatmap from fragment density + somatic arousal
  const heatmapCells = useMemo(() => {
    const cells: { row: number; col: number; density: number; somatic: boolean }[] = [];
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const xMin = (c / GRID) * 100, xMax = ((c + 1) / GRID) * 100;
        const yMin = (r / GRID) * 100, yMax = ((r + 1) / GRID) * 100;
        const inCell = fragments.filter(
          (f) => f.x >= xMin && f.x < xMax && f.y >= yMin && f.y < yMax
        );
        const density = Math.min(1, inCell.length / Math.max(sessions.length, 1));
        const somatic = inCell.some((f) => f.type === "haptic" && (f.confidence ?? 0) >= 0.75);
        cells.push({ row: r, col: c, density, somatic });
      }
    }
    return cells;
  }, [fragments, sessions]);

  return (
    <div className="space-y-4">
      {/* Heatmap */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="font-mono text-xs text-muted-foreground mb-3">
          MULTIDIMENSIONAL BAYESIAN HEATMAP — FRAGMENT DENSITY × SOMATIC AROUSAL
        </div>
        {fragments.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground text-sm">
            No fragments yet. Capture data in the Ingestion module.
          </div>
        ) : (
          <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${GRID}, 1fr)` }}>
            {heatmapCells.map((cell, i) => (
              <motion.div
                key={i}
                className="aspect-square rounded-sm relative"
                style={{
                  background: cell.density > 0
                    ? `hsl(174 70% ${50 - cell.density * 30}% / ${0.2 + cell.density * 0.8})`
                    : "hsl(var(--secondary) / 0.3)",
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.005 }}
              >
                {cell.somatic && cell.density > 0.3 && (
                  <motion.div
                    className="absolute inset-0 rounded-sm border border-destructive/40"
                    animate={{ opacity: [0.3, 0.8, 0.3] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                )}
              </motion.div>
            ))}
          </div>
        )}
        <div className="flex items-center gap-4 mt-3 font-mono text-[9px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <div className="h-2 w-2 rounded-sm" style={{ background: "hsl(174 70% 35% / 0.6)" }} /> HIGH DENSITY
          </span>
          <span className="flex items-center gap-1">
            <div className="h-2 w-2 rounded-sm border border-destructive/60" /> SOMATIC AROUSAL
          </span>
        </div>
      </div>

      {/* Dimensional Reliability */}
      {matrix && (
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="font-mono text-xs text-muted-foreground mb-3">
            DIMENSIONAL RELIABILITY — F1-F20 CATEGORY SCORES
          </div>
          <div className="grid grid-cols-6 gap-4">
            {CATEGORIES.map((cat) => {
              const score = matrix.categoryScores[cat] ?? 0;
              return (
                <div key={cat} className="text-center">
                  <div className="font-mono text-[8px] text-muted-foreground uppercase mb-1">{CAT_LABELS[cat]}</div>
                  <div className="relative mx-auto h-16 w-16">
                    <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                      <circle cx="50" cy="50" r="38" fill="none" stroke="hsl(var(--border))" strokeWidth="5" />
                      <motion.circle
                        cx="50" cy="50" r="38" fill="none"
                        stroke={score >= 0.7 ? "hsl(var(--primary))" : score >= 0.4 ? "hsl(var(--warning-amber))" : "hsl(var(--destructive))"}
                        strokeWidth="5" strokeLinecap="round"
                        strokeDasharray={`${score * 239} 239`}
                        initial={{ strokeDasharray: "0 239" }}
                        animate={{ strokeDasharray: `${score * 239} 239` }}
                        transition={{ duration: 1 }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-sm font-bold font-mono">{score.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* RCW Nodes */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="font-mono text-xs text-muted-foreground mb-3">
          RESONANT CONSISTENCY WEIGHTS — TOP EVIDENCE NODES
        </div>
        <div className="space-y-2">
          {rcwNodes.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No resonant nodes yet.</p>
          ) : (
            rcwNodes.sort((a, b) => b.resonance - a.resonance).slice(0, 10).map((node, i) => (
              <motion.div
                key={node.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 rounded border border-border p-2"
              >
                <div className={`h-2 w-2 rounded-full ${
                  node.variance ? "bg-[hsl(var(--spectral-variance))]" :
                  node.resonance >= 0.8 ? "bg-primary" : "bg-muted-foreground"
                }`} />
                <div className="flex-1 min-w-0">
                  <span className="text-sm truncate block">{node.label}</span>
                  <span className="font-mono text-[9px] text-muted-foreground">
                    S[{node.sessions.join(",")}] {node.variance ? "• SPECTRAL VARIANCE" : ""}
                  </span>
                </div>
                <div className="text-right">
                  <span className={`font-mono text-sm font-bold ${
                    node.resonance >= 0.8 ? "text-primary" : node.resonance >= 0.5 ? "text-[hsl(var(--warning-amber))]" : "text-destructive"
                  }`}>
                    {node.resonance.toFixed(2)}
                  </span>
                </div>
                <div className="w-16">
                  <div className="h-1.5 rounded-full bg-secondary">
                    <motion.div
                      className={`h-full rounded-full ${
                        node.resonance >= 0.8 ? "bg-primary" : node.resonance >= 0.5 ? "bg-[hsl(var(--warning-amber))]" : "bg-destructive"
                      }`}
                      initial={{ width: 0 }}
                      animate={{ width: `${node.resonance * 100}%` }}
                      transition={{ duration: 0.6, delay: i * 0.05 }}
                    />
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
