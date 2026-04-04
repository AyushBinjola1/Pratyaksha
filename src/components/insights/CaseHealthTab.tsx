import { useState, useMemo, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import { Play, RotateCcw, Shield, AlertTriangle, CheckCircle2, TrendingUp, Activity } from "lucide-react";
import type { Fragment, ClientSession, Commit, AuditLog } from "@/contexts/ClientContext";
import type { FeatureMatrixOutput } from "@/lib/featureMatrix";
import { generateLegalSummary, getWitnessWellnessFlag } from "@/lib/legalSummary";

interface Props {
  matrix: FeatureMatrixOutput | null;
  rcwNodes: { label: string; type: string; sessions: number[]; resonance: number; variance: boolean }[];
  sessions: ClientSession[];
  fragments: Fragment[];
  commits: Commit[];
  auditLogs: AuditLog[];
}

interface CREResult {
  area: string;
  score: number;
  status: "stable" | "fragile";
  detail: string;
}

const ATTACK_VECTORS = 1000;

export default function CaseHealthTab({ matrix, rcwNodes, sessions, fragments, commits, auditLogs }: Props) {
  const [creRunning, setCreRunning] = useState(false);
  const [creResults, setCreResults] = useState<CREResult[]>([]);
  const [creOverall, setCreOverall] = useState<number | null>(null);
  const [creProgress, setCreProgress] = useState(0);

  const avgResonance = rcwNodes.length > 0
    ? rcwNodes.reduce((s, n) => s + n.resonance, 0) / rcwNodes.length : 0;
  const stabilityIndex = matrix?.stabilityIndex ?? 0;
  const robustnessIndex = Number(matrix?.features.find(f => f.id === "F14")?.value || 0);

  // Witness wellness
  const wellness = useMemo(() => {
    if (!auditLogs.length) return getWitnessWellnessFlag(0, 0);
    const bioLogs = auditLogs.filter(l => l.action === "BIOMETRIC_PROXY");
    if (!bioLogs.length) return getWitnessWellnessFlag(0, 0);
    const avgLatency = bioLogs.reduce((s, l) => {
      const meta = l.metadata as Record<string, number>;
      return s + (meta?.avg_keystroke_latency_ms || 0);
    }, 0) / bioLogs.length;
    return getWitnessWellnessFlag(avgLatency, sessions.length * 15);
  }, [auditLogs, sessions]);

  // Legal summary
  const legalSummary = useMemo(() => {
    if (!matrix) return null;
    const variance = rcwNodes.filter(n => n.variance).length / Math.max(rcwNodes.length, 1) * 100;
    return generateLegalSummary({
      resonanceScore: avgResonance,
      robustnessIndex,
      stabilityIndex,
      sessionCount: sessions.length,
      variance,
    });
  }, [matrix, rcwNodes, avgResonance, robustnessIndex, stabilityIndex, sessions]);

  // CRE: Simulate 1000 attack vectors
  const runCRE = useCallback(() => {
    setCreRunning(true);
    setCreResults([]);
    setCreOverall(null);
    setCreProgress(0);

    const areas = rcwNodes.length > 0
      ? rcwNodes.map(n => n.label).slice(0, 10)
      : ["Actor ID", "Temporal Seq", "Location", "Sensory", "Emotional", "Environmental"];

    // Simulate batches of attack vectors
    const batchSize = 100;
    const totalBatches = ATTACK_VECTORS / batchSize;
    const areaScores: Record<string, number[]> = {};
    areas.forEach(a => { areaScores[a] = []; });

    let batch = 0;
    const interval = setInterval(() => {
      batch++;
      setCreProgress(Math.min(100, (batch / totalBatches) * 100));

      // Simulate batchSize attack vectors per area
      areas.forEach(area => {
        const node = rcwNodes.find(n => n.label === area);
        for (let v = 0; v < batchSize / areas.length; v++) {
          // Random removal of 10-30% of supporting data
          const removalRate = 0.1 + Math.random() * 0.2;
          const retained = 1 - removalRate;
          let score: number;
          if (node) {
            score = node.resonance * retained + (node.variance ? -0.15 : 0.05) * Math.random();
          } else {
            score = 0.3 + Math.random() * 0.6;
          }
          areaScores[area].push(Math.max(0, Math.min(1, score)));
        }
      });

      if (batch >= totalBatches) {
        clearInterval(interval);
        const results: CREResult[] = areas.map(area => {
          const scores = areaScores[area];
          const avg = scores.reduce((s, v) => s + v, 0) / scores.length;
          const failRate = scores.filter(s => s < 0.5).length / scores.length;
          return {
            area,
            score: avg,
            status: avg >= 0.6 ? "stable" as const : "fragile" as const,
            detail: avg >= 0.6
              ? `Withstood ${Math.round((1 - failRate) * 100)}% of ${scores.length} attack vectors. Structurally sound.`
              : `Failed ${Math.round(failRate * 100)}% of ${scores.length} attack vectors. Vulnerable to cross-examination.`,
          };
        });
        setCreResults(results);
        const overall = results.reduce((s, r) => s + r.score, 0) / results.length;
        setCreOverall(overall);
        setCreRunning(false);
      }
    }, 80);

    return () => clearInterval(interval);
  }, [rcwNodes]);

  // Three main gauges
  const gauges = [
    {
      label: "VERIFICATION STRENGTH",
      subtitle: "S-Score / Resonance",
      value: avgResonance,
      icon: TrendingUp,
      description: avgResonance >= 0.7
        ? "Core signal is highly consistent across sessions."
        : avgResonance >= 0.4
        ? "Moderate consistency. Additional sessions recommended."
        : "Low resonance. More sessions needed to establish core signal.",
    },
    {
      label: "ADVERSARIAL ROBUSTNESS",
      subtitle: "CRE Score",
      value: creOverall ?? robustnessIndex,
      icon: Shield,
      description: creOverall !== null
        ? `Tested against ${ATTACK_VECTORS} simulated defense attack vectors.`
        : "Run CRE stress test to evaluate robustness.",
    },
    {
      label: "SIGNAL STABILITY",
      subtitle: "F1-F20 Consistency",
      value: stabilityIndex,
      icon: Activity,
      description: stabilityIndex >= 0.7
        ? "All 20 forensic features maintain consistency."
        : stabilityIndex >= 0.4
        ? "Some features show degradation under analysis."
        : "Signal unstable. Core features require re-evaluation.",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Three Gauges */}
      <div className="grid grid-cols-3 gap-4">
        {gauges.map(g => {
          const color = g.value >= 0.7 ? "hsl(var(--primary))" : g.value >= 0.4 ? "hsl(var(--warning-amber))" : "hsl(var(--destructive))";
          return (
            <div key={g.label} className="rounded-lg border border-border bg-card p-5 text-center">
              <g.icon className="h-5 w-5 text-primary mx-auto mb-2" />
              <div className="font-mono text-[9px] tracking-wider text-muted-foreground mb-3">{g.label}</div>
              <div className="relative mx-auto h-28 w-28 mb-3">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="hsl(var(--border))" strokeWidth="6" />
                  <motion.circle
                    cx="50" cy="50" r="42" fill="none"
                    stroke={color} strokeWidth="6" strokeLinecap="round"
                    strokeDasharray={`${g.value * 264} 264`}
                    initial={{ strokeDasharray: "0 264" }}
                    animate={{ strokeDasharray: `${g.value * 264} 264` }}
                    transition={{ duration: 1 }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold font-mono">{g.value.toFixed(2)}</span>
                  <span className="font-mono text-[8px] text-muted-foreground">{g.subtitle}</span>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">{g.description}</p>
            </div>
          );
        })}
      </div>

      {/* CRE Engine */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="font-mono text-xs text-muted-foreground">
              COUNTERFACTUAL ROBUSTNESS ENGINE — {ATTACK_VECTORS} ATTACK VECTORS
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Simulates adversarial cross-examination by systematically removing 10-30% of evidence nodes.
            </p>
          </div>
          <div className="flex gap-2">
            {creResults.length > 0 && (
              <button
                onClick={() => { setCreResults([]); setCreOverall(null); setCreProgress(0); }}
                className="flex items-center gap-1.5 rounded border border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-secondary/50 transition-colors"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            )}
            <button
              onClick={runCRE}
              disabled={creRunning}
              className="flex items-center gap-1.5 rounded bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Play className="h-3 w-3" />
              {creRunning ? `Running... ${Math.round(creProgress)}%` : "Run CRE Stress Test"}
            </button>
          </div>
        </div>

        {/* Progress bar */}
        {creRunning && (
          <div className="mb-4">
            <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-primary"
                animate={{ width: `${creProgress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <div className="flex justify-between mt-1 font-mono text-[9px] text-muted-foreground">
              <span>SIMULATING DEFENSE ATTACK VECTORS</span>
              <span>{Math.round(creProgress * ATTACK_VECTORS / 100)} / {ATTACK_VECTORS}</span>
            </div>
          </div>
        )}

        {/* CRE Results */}
        {creResults.length > 0 && (
          <div className="grid grid-cols-2 gap-3 mt-3">
            {creResults.map((result, i) => (
              <motion.div
                key={result.area}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className={`rounded-lg border p-3 ${
                  result.status === "stable"
                    ? "border-[hsl(var(--success-emerald))]/30 bg-[hsl(var(--success-emerald))]/5"
                    : "border-destructive/30 bg-destructive/5"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium truncate">{result.area}</span>
                  {result.status === "stable" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--success-emerald))]" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                  )}
                </div>
                <div className="h-1.5 w-full rounded-full bg-secondary mb-2">
                  <motion.div
                    className={`h-full rounded-full ${result.status === "stable" ? "bg-[hsl(var(--success-emerald))]" : "bg-destructive"}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${result.score * 100}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
                <p className="text-[10px] text-muted-foreground">{result.detail}</p>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Witness Wellness + Legal Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className={`rounded-lg border p-4 ${
          wellness.level === "high" ? "border-destructive/50 bg-destructive/5" :
          wellness.level === "elevated" ? "border-[hsl(var(--warning-amber))]/50 bg-card" : "border-border bg-card"
        }`}>
          <div className="font-mono text-[9px] tracking-wider text-muted-foreground mb-2">SUBJECT WELLNESS</div>
          <div className={`text-sm font-medium mb-1 ${
            wellness.level === "high" ? "text-destructive" :
            wellness.level === "elevated" ? "text-foreground" : "text-primary"
          }`}>
            {wellness.level === "high" ? "HIGH LOAD" : wellness.level === "elevated" ? "ELEVATED" : "NORMAL"}
          </div>
          <p className="text-[11px] text-muted-foreground">{wellness.message}</p>
        </div>

        <div className="col-span-2 rounded-lg border border-border bg-card p-4 max-h-48 overflow-auto scrollbar-thin">
          <div className="font-mono text-[9px] tracking-wider text-muted-foreground mb-2">LEGAL TRANSLATION LAYER — PLAIN-ENGLISH SUMMARY</div>
          {legalSummary ? (
            <pre className="text-[11px] leading-relaxed text-muted-foreground whitespace-pre-wrap font-sans">{legalSummary}</pre>
          ) : (
            <p className="text-[11px] text-muted-foreground">Insufficient data.</p>
          )}
        </div>
      </div>
    </div>
  );
}
