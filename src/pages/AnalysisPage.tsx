import { useMemo, lazy, Suspense } from "react";
import { motion } from "framer-motion";
import { BarChart3, Zap, AlertTriangle, TrendingUp, Layers, Activity } from "lucide-react";
import { useClient } from "@/contexts/ClientContext";
import { computeFeatureMatrix, type FeatureResult } from "@/lib/featureMatrix";
const VolumetricPointCloud = lazy(() => import("@/components/somatic/VolumetricPointCloud"));

const categoryLabels: Record<string, string> = {
  spatial: "SPATIAL",
  temporal: "TEMPORAL",
  somatic: "SOMATIC",
  linguistic: "LINGUISTIC",
  systemic: "SYSTEMIC",
  relational: "RELATIONAL",
};

const categoryColors: Record<string, string> = {
  spatial: "text-primary",
  temporal: "text-evidence-warning",
  somatic: "text-evidence-fragile",
  linguistic: "text-evidence-spectral",
  systemic: "text-evidence-success",
  relational: "text-muted-foreground",
};

function ResonanceBar({ value, label }: { value: number; label: string }) {
  const color = value >= 0.7 ? "bg-primary" : value >= 0.4 ? "bg-evidence-warning" : "bg-evidence-fragile";
  return (
    <div className="space-y-1">
      <div className="flex justify-between font-mono text-[10px]">
        <span className="text-muted-foreground">{label}</span>
        <span className={value >= 0.7 ? "text-primary" : value >= 0.4 ? "text-evidence-warning" : "text-evidence-fragile"}>
          {value.toFixed(2)}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-secondary">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${value * 100}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

export default function AnalysisPage() {
  const { activeClient, fragments, sessions, commits, auditLogs, computeRCW } = useClient();
  const rcwNodes = useMemo(() => computeRCW(), [fragments, sessions]);

  const matrix = useMemo(() => {
    if (!activeClient) return null;
    return computeFeatureMatrix(fragments, sessions, commits, auditLogs, rcwNodes);
  }, [activeClient, fragments, sessions, commits, auditLogs, rcwNodes]);

  const stats = useMemo(() => {
    const highRes = rcwNodes.filter((n) => n.resonance >= 0.8).length;
    const spectral = rcwNodes.filter((n) => n.variance).length;
    const avgRes = rcwNodes.length > 0 ? rcwNodes.reduce((s, n) => s + n.resonance, 0) / rcwNodes.length : 0;
    return { highRes, spectral, avgRes, total: rcwNodes.length };
  }, [rcwNodes]);

  // Heatmap with somatic arousal pulsation
  const heatmapCells = useMemo(() => {
    const gridSize = 12;
    const gridHeight = 8;
    const cells: { x: number; y: number; intensity: number; somaticArousal: boolean }[] = [];

    for (let gx = 0; gx < gridSize; gx++) {
      for (let gy = 0; gy < gridHeight; gy++) {
        let density = 0;
        let somaticCount = 0;
        const cellCenterX = (gx / gridSize) * 100 + (100 / gridSize / 2);
        const cellCenterY = (gy / gridHeight) * 100 + (100 / gridHeight / 2);

        for (const f of fragments) {
          const dist = Math.sqrt((f.x - cellCenterX) ** 2 + (f.y - cellCenterY) ** 2);
          const influence = Math.max(0, 1 - dist / 30) * f.confidence;
          density += influence;
          if (influence > 0.1 && (f.type === "haptic" || f.type === "sound" || f.type === "smell")) {
            somaticCount++;
          }
        }

        cells.push({ x: gx, y: gy, intensity: Math.min(1, density), somaticArousal: somaticCount >= 2 });
      }
    }
    return cells;
  }, [fragments]);

  if (!activeClient) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <div className="text-center">
          <BarChart3 className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Select a client from Chamber Overview</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full gap-4 p-4 overflow-auto">
      <div className="flex flex-1 flex-col gap-4">
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "TOTAL NODES", value: stats.total, icon: BarChart3, sub: `Across ${sessions.length} sessions` },
            { label: "HIGH RESONANCE", value: stats.highRes, icon: Zap, sub: "≥ 0.80 RCW score" },
            { label: "SPECTRAL VARIANCE", value: stats.spectral, icon: AlertTriangle, sub: "Divergent data" },
            { label: "STABILITY (F1-F20)", value: matrix?.stabilityIndex.toFixed(2) || "—", icon: Activity, sub: "Feature matrix index" },
          ].map((stat) => (
            <motion.div
              key={stat.label}
              className="rounded-lg border border-border bg-card p-3"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center gap-2 mb-1">
                <stat.icon className="h-3.5 w-3.5 text-primary" />
                <span className="font-mono text-[9px] tracking-wider text-muted-foreground">{stat.label}</span>
              </div>
              <div className="text-2xl font-semibold text-foreground">{stat.value}</div>
              <div className="font-mono text-[9px] text-muted-foreground">{stat.sub}</div>
            </motion.div>
          ))}
        </div>

        {/* Multidimensional heatmap */}
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-4 py-2">
            <div className="h-2 w-2 rounded-full bg-primary animate-pulse-teal" />
            <span className="font-mono text-xs text-muted-foreground">TRUTH FIELD DENSITY — MULTIDIMENSIONAL BAYESIAN HEATMAP</span>
          </div>
          <div className="p-4 flex items-center justify-center">
            {fragments.length > 0 ? (
              <>
                <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(12, 1fr)` }}>
                  {heatmapCells.map((cell, i) => (
                    <motion.div
                      key={i}
                      className={`h-10 w-10 rounded-sm ${cell.somaticArousal ? "animate-pulse" : ""}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.005 }}
                      style={{
                        backgroundColor: cell.somaticArousal && cell.intensity > 0.5
                          ? `hsl(0 72% 51% / ${cell.intensity * 0.7})`
                          : cell.intensity > 0.7
                          ? `hsl(174 90% 55% / ${cell.intensity * 0.8})`
                          : cell.intensity > 0.3
                          ? `hsl(174 50% 40% / ${cell.intensity * 0.6})`
                          : `hsl(216 20% 25% / ${0.3 + cell.intensity * 0.3})`,
                        boxShadow: cell.somaticArousal && cell.intensity > 0.5
                          ? `0 0 8px hsl(0 72% 51% / 0.4)`
                          : undefined,
                      }}
                      title={`Density: ${cell.intensity.toFixed(2)}${cell.somaticArousal ? " ⚡ HIGH-SOMATIC AROUSAL" : ""}`}
                    />
                  ))}
                </div>
                <div className="ml-4 flex flex-col justify-between h-full py-2">
                  <span className="font-mono text-[9px] text-evidence-fragile">SOMATIC</span>
                  <span className="font-mono text-[9px] text-primary">HIGH</span>
                  <div className="w-3 flex-1 my-2 rounded-full" style={{
                    background: "linear-gradient(to bottom, hsl(0 72% 51%), hsl(174 90% 55%), hsl(174 50% 40%), hsl(216 20% 25%))"
                  }} />
                  <span className="font-mono text-[9px] text-muted-foreground">LOW</span>
                </div>
              </>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                <Layers className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No fragments captured yet</p>
                <p className="text-xs mt-1">Place fragments in the Ingestion Grid to generate heatmap</p>
              </div>
            )}
          </div>
        </div>

        {/* 3D Volumetric Point Cloud */}
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-4 py-2">
            <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            <span className="font-mono text-xs text-muted-foreground">VOLUMETRIC POINT CLOUD — RCW-WEIGHTED 3D VISUALIZATION</span>
          </div>
          <div className="p-4">
            <Suspense fallback={<div className="h-80 flex items-center justify-center text-muted-foreground text-sm">Loading 3D point cloud...</div>}>
              <VolumetricPointCloud fragments={fragments} rcwNodes={rcwNodes} sessionCount={sessions.length} />
            </Suspense>
          </div>
        </div>

        {/* Feature Matrix F1-F20 */}
        {matrix && (
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border px-4 py-2">
              <Activity className="h-3.5 w-3.5 text-primary" />
              <span className="font-mono text-xs text-muted-foreground">FEATURE MATRIX — F1 THROUGH F20</span>
            </div>
            <div className="p-3">
              {/* Category score summary */}
              <div className="grid grid-cols-6 gap-2 mb-4">
                {Object.entries(matrix.categoryScores).map(([cat, score]) => (
                  <div key={cat} className="rounded border border-border bg-secondary/20 p-2 text-center">
                    <div className={`font-mono text-[8px] tracking-wider ${categoryColors[cat] || "text-muted-foreground"}`}>
                      {categoryLabels[cat] || cat.toUpperCase()}
                    </div>
                    <div className={`text-lg font-bold font-mono ${
                      score >= 0.7 ? "text-primary" : score >= 0.4 ? "text-evidence-warning" : "text-evidence-fragile"
                    }`}>
                      {score.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
              {/* Individual features */}
              <div className="grid grid-cols-2 gap-2">
                {matrix.features.map((f, idx) => (
                  <motion.div
                    key={f.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: idx * 0.03 }}
                    className={`rounded border p-2 ${
                      f.status === "stable" ? "border-primary/20 bg-primary/5" :
                      f.status === "warning" ? "border-evidence-warning/20 bg-evidence-warning/5" :
                      "border-evidence-fragile/20 bg-evidence-fragile/5"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[9px] text-muted-foreground">{f.id}</span>
                        <span className="text-[11px] font-medium">{f.name}</span>
                      </div>
                      <span className={`font-mono text-xs font-bold ${
                        f.status === "stable" ? "text-primary" : f.status === "warning" ? "text-evidence-warning" : "text-evidence-fragile"
                      }`}>
                        {f.value.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-1 w-full rounded-full bg-secondary">
                      <motion.div
                        className={`h-full rounded-full ${
                          f.status === "stable" ? "bg-primary" : f.status === "warning" ? "bg-evidence-warning" : "bg-evidence-fragile"
                        }`}
                        initial={{ width: 0 }}
                        animate={{ width: `${f.value * 100}%` }}
                        transition={{ duration: 0.6, delay: idx * 0.03 }}
                      />
                    </div>
                    <p className="font-mono text-[9px] text-muted-foreground mt-1 leading-tight">{f.detail}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RCW node list */}
      <div className="w-72 rounded-lg border border-border bg-card overflow-hidden shrink-0">
        <div className="border-b border-border px-4 py-2">
          <span className="font-mono text-xs text-muted-foreground">RESONANT CONSISTENCY WEIGHTS</span>
        </div>
        <div className="p-3 space-y-3 overflow-auto h-[calc(100%-36px)] scrollbar-thin">
          {rcwNodes.length > 0 ? (
            rcwNodes
              .sort((a, b) => b.resonance - a.resonance)
              .map((node, i) => (
                <motion.div
                  key={`${node.label}-${node.type}`}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={`rounded-lg border p-3 ${
                    node.variance
                      ? "border-evidence-spectral/30 bg-evidence-spectral/5"
                      : node.resonance >= 0.8
                      ? "border-primary/20 bg-primary/5"
                      : "border-border bg-secondary/20"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">{node.label}</span>
                    {node.variance && (
                      <span className="rounded bg-evidence-spectral/20 px-1.5 py-0.5 font-mono text-[9px] text-evidence-spectral">
                        SPECTRAL
                      </span>
                    )}
                  </div>
                  <ResonanceBar value={node.resonance} label={`${node.sessions.length}/${sessions.length} Sessions`} />
                  <div className="mt-2 flex gap-1">
                    {sessions.map((s) => (
                      <div
                        key={s.id}
                        className={`h-1 flex-1 rounded-full ${
                          node.sessions.includes(s.session_number) ? "bg-primary/60" : "bg-secondary"
                        }`}
                      />
                    ))}
                  </div>
                </motion.div>
              ))
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <BarChart3 className="h-8 w-8 mb-2 opacity-30" />
              <p className="text-xs">Capture fragments to compute RCW</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
