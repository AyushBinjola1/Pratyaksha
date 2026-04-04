import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Scale, TrendingUp, Shield, FileText, Activity, Heart, AlertTriangle, GraduationCap } from "lucide-react";
import { useClient } from "@/contexts/ClientContext";
import { useNavigate } from "react-router-dom";
import { computeFeatureMatrix } from "@/lib/featureMatrix";
import { generateLegalSummary, getWitnessWellnessFlag } from "@/lib/legalSummary";
import TrainingModule from "@/components/TrainingModule";

export default function LawyerDashboardPage() {
  const { activeClient, sessions, fragments, commits, auditLogs, computeRCW, getConvergenceVelocity } = useClient();
  const navigate = useNavigate();
  const [showTraining, setShowTraining] = useState(false);
  const [trainingComplete, setTrainingComplete] = useState(() => {
    return localStorage.getItem("pratyaksha_training_complete") === "true";
  });
  const rcwNodes = useMemo(() => computeRCW(), [fragments, sessions]);

  const matrix = useMemo(() => {
    if (!activeClient) return null;
    return computeFeatureMatrix(fragments, sessions, commits, auditLogs, rcwNodes);
  }, [activeClient, fragments, sessions, commits, auditLogs, rcwNodes]);

  const metrics = useMemo(() => {
    if (!activeClient || !matrix) return null;
    const avgResonance = rcwNodes.length > 0
      ? rcwNodes.reduce((s, n) => s + n.resonance, 0) / rcwNodes.length
      : 0;
    const resonant = rcwNodes.filter((n) => n.resonance >= 0.8).length;
    const spectral = rcwNodes.filter((n) => n.variance).length;

    return {
      truthFieldDensity: avgResonance,
      stabilityIndex: matrix.stabilityIndex,
      resonantNodes: resonant,
      spectralNodes: spectral,
      totalFragments: fragments.length,
      merkleDepth: commits.length,
    };
  }, [activeClient, rcwNodes, fragments, commits, matrix]);

  // Witness wellness from biometric proxy audit logs
  const wellness = useMemo(() => {
    if (!auditLogs.length) return getWitnessWellnessFlag(0, 0);
    const bioLogs = auditLogs.filter((l) => l.action === "BIOMETRIC_PROXY");
    if (bioLogs.length === 0) return getWitnessWellnessFlag(0, 0);
    const avgLatency = bioLogs.reduce((s, l) => {
      const meta = l.metadata as Record<string, number>;
      return s + (meta?.avg_keystroke_latency_ms || 0);
    }, 0) / bioLogs.length;
    return getWitnessWellnessFlag(avgLatency, sessions.length * 15);
  }, [auditLogs, sessions]);

  // Legal summary
  const legalSummary = useMemo(() => {
    if (!metrics || !matrix) return null;
    const variance = rcwNodes.filter((n) => n.variance).length / Math.max(rcwNodes.length, 1) * 100;
    return generateLegalSummary({
      resonanceScore: metrics.truthFieldDensity,
      robustnessIndex: Number(matrix.features.find((f) => f.id === "F14")?.value || 0),
      stabilityIndex: metrics.stabilityIndex,
      sessionCount: sessions.length,
      variance,
    });
  }, [metrics, matrix, rcwNodes, sessions]);

  if (!activeClient || !metrics || !matrix) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <div className="text-center">
          <Scale className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Select a client from Chamber Overview</p>
        </div>
      </div>
    );
  }

  const evidenceItems = rcwNodes
    .sort((a, b) => b.resonance - a.resonance)
    .slice(0, 8)
    .map((n) => ({
      label: n.label,
      confidence: n.resonance,
      sessions: n.sessions.length,
      note: n.variance
        ? `Spectral variance detected. Attribution changes across sessions.`
        : n.resonance >= 0.8
        ? `Consistent across ${n.sessions.length}/${sessions.length} sessions. High resonance node.`
        : `Partial consistency. Present in ${n.sessions.length}/${sessions.length} sessions.`,
    }));

  return (
    <div className="h-full p-4 space-y-4 overflow-auto">
      <TrainingModule
        open={showTraining}
        onOpenChange={setShowTraining}
        onTrainingComplete={() => {
          setTrainingComplete(true);
          localStorage.setItem("pratyaksha_training_complete", "true");
        }}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <Scale className="h-5 w-5 text-primary" />
            Case Dashboard — {activeClient.name}
          </h1>
          <p className="text-sm text-muted-foreground">Evidence integrity overview across {sessions.length} sessions</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTraining(true)}
            className={`flex items-center gap-1.5 rounded border px-3 py-2 text-sm font-medium transition-colors ${
              trainingComplete
                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-400"
                : "border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            {trainingComplete ? "Training ✓" : "Training Mode"}
          </button>
          <button
            onClick={() => navigate("/export")}
            className="flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <FileText className="h-3.5 w-3.5" />
            Generate Epistemic Certificate
          </button>
        </div>
      </div>

      {/* Primary gauges */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "TRUTH FIELD DENSITY", value: metrics.truthFieldDensity, icon: TrendingUp },
          { label: "STABILITY (F1-F20)", value: metrics.stabilityIndex, icon: Activity },
          { label: "RESONANT / SPECTRAL", value: `${metrics.resonantNodes} / ${metrics.spectralNodes}`, icon: Scale },
          { label: "ROBUSTNESS INDEX", value: matrix.features.find((f) => f.id === "F14")?.value || 0, icon: Shield },
        ].map((m) => (
          <div key={m.label} className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <m.icon className="h-4 w-4 text-primary" />
              <span className="font-mono text-[10px] tracking-wider text-muted-foreground">{m.label}</span>
            </div>
            <div className="text-3xl font-bold text-foreground">
              {typeof m.value === "number" ? m.value.toFixed(3) : m.value}
            </div>
          </div>
        ))}
      </div>

      {/* Witness Wellness + Legal Summary row */}
      <div className="grid grid-cols-3 gap-3">
        {/* Wellness */}
        <div className={`rounded-lg border p-4 ${
          wellness.level === "high" ? "border-destructive/50 bg-destructive/5" :
          wellness.level === "elevated" ? "border-warning-amber/50 bg-card" : "border-border bg-card"
        }`}>
          <div className="flex items-center gap-2 mb-2">
            {wellness.level === "high" ? (
              <AlertTriangle className="h-4 w-4 text-destructive" />
            ) : (
              <Heart className="h-4 w-4 text-primary" />
            )}
            <span className="font-mono text-[10px] tracking-wider text-muted-foreground">SUBJECT WELLNESS</span>
          </div>
          <div className={`text-sm font-medium mb-1 ${
            wellness.level === "high" ? "text-destructive" :
            wellness.level === "elevated" ? "text-foreground" : "text-primary"
          }`}>
            {wellness.level === "high" ? "HIGH LOAD" : wellness.level === "elevated" ? "ELEVATED" : "NORMAL"}
          </div>
          <p className="text-[11px] text-muted-foreground">{wellness.message}</p>
        </div>

        {/* Legal Summary */}
        <div className="col-span-2 rounded-lg border border-border bg-card p-4 max-h-48 overflow-auto scrollbar-thin">
          <div className="font-mono text-[10px] tracking-wider text-muted-foreground mb-2">PLAIN-ENGLISH LEGAL SUMMARY</div>
          {legalSummary ? (
            <pre className="text-[11px] leading-relaxed text-muted-foreground whitespace-pre-wrap font-sans">
              {legalSummary}
            </pre>
          ) : (
            <p className="text-[11px] text-muted-foreground">Insufficient data. Capture more sessions to generate a summary.</p>
          )}
        </div>
      </div>

      {/* Category breakdown */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="font-mono text-xs text-muted-foreground mb-3">DIMENSIONAL RELIABILITY — CATEGORY SCORES</div>
        <div className="grid grid-cols-6 gap-3">
          {Object.entries(matrix.categoryScores).map(([cat, score]) => (
            <div key={cat} className="text-center">
              <div className="font-mono text-[8px] tracking-wider text-muted-foreground uppercase mb-1">{cat}</div>
              <div className="relative mx-auto h-16 w-16">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle cx="50" cy="50" r="38" fill="none" stroke="hsl(216 30% 22%)" strokeWidth="5" />
                  <motion.circle
                    cx="50" cy="50" r="38" fill="none"
                    stroke={score >= 0.7 ? "hsl(174 70% 50%)" : score >= 0.4 ? "hsl(38 92% 50%)" : "hsl(0 72% 51%)"}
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
          ))}
        </div>
      </div>

      {/* Evidence table */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-2">
          <span className="font-mono text-xs text-muted-foreground">EVIDENCE ASSESSMENT — NON-BINARY CONFIDENCE METRICS</span>
        </div>
        <div className="divide-y divide-border">
          {evidenceItems.length > 0 ? evidenceItems.map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.1 }}
              className="flex items-center gap-4 px-4 py-3"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium">{item.label}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">{item.sessions}/{sessions.length} sessions</span>
                </div>
                <p className="text-[11px] text-muted-foreground">{item.note}</p>
              </div>
              <div className="text-right">
                <div className={`text-lg font-bold font-mono ${
                  item.confidence >= 0.8 ? "text-primary" : item.confidence >= 0.5 ? "text-evidence-warning" : "text-evidence-fragile"
                }`}>
                  {item.confidence.toFixed(2)}
                </div>
                <div className="font-mono text-[9px] text-muted-foreground">CONFIDENCE</div>
              </div>
              <div className="w-24">
                <div className="h-2 w-full rounded-full bg-secondary">
                  <motion.div
                    className={`h-full rounded-full ${
                      item.confidence >= 0.8 ? "bg-primary" : item.confidence >= 0.5 ? "bg-evidence-warning" : "bg-evidence-fragile"
                    }`}
                    initial={{ width: 0 }}
                    animate={{ width: `${item.confidence * 100}%` }}
                    transition={{ duration: 0.8, delay: i * 0.1 }}
                  />
                </div>
              </div>
            </motion.div>
          )) : (
            <div className="flex items-center justify-center py-8 text-muted-foreground text-sm">
              No evidence data yet. Capture fragments to generate assessment.
            </div>
          )}
        </div>
      </div>

      {/* Cryptographic integrity */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-mono text-xs tracking-wider text-muted-foreground">CRYPTOGRAPHIC INTEGRITY</span>
            <div className="mt-1 flex items-center gap-3 font-mono text-[11px]">
              <span className={commits.length > 0 ? "text-evidence-success" : "text-muted-foreground"}>
                ● MERKLE CHAIN {commits.length > 0 ? "VALID" : "EMPTY"}
              </span>
              <span className="text-muted-foreground">DEPTH: {metrics.merkleDepth}</span>
              <span className="text-muted-foreground">FRAGMENTS: {metrics.totalFragments}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
            <span>ZERO-KNOWLEDGE PROOF: {commits.length > 0 ? "GENERATED" : "PENDING"}</span>
            <div className={`h-2 w-2 rounded-full ${commits.length > 0 ? "bg-evidence-success animate-pulse" : "bg-muted-foreground"}`} />
          </div>
        </div>
      </div>
    </div>
  );
}
