import { useState, useMemo, lazy, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Map, Gauge, Fingerprint, FileText, Activity, TrendingUp, Shield, AlertTriangle, CheckCircle2, Info, Zap, Play, Users } from "lucide-react";
import { useClient, KeyFinding } from "@/contexts/ClientContext";
import { computeFeatureMatrix } from "@/lib/featureMatrix";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";

const TopographyTab = lazy(() => import("@/components/insights/TopographyTab"));
const CaseHealthTab = lazy(() => import("@/components/insights/CaseHealthTab"));
const ShadowGraphTab = lazy(() => import("@/components/insights/ShadowGraphTab"));
const AuditTrailTab = lazy(() => import("@/components/insights/AuditTrailTab"));
const CrossConsensusTab = lazy(() => import("@/components/insights/CrossConsensusTab"));

function TabLoader() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="text-center">
        <div className="h-6 w-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-3" />
        <p className="font-mono text-[10px] text-muted-foreground">COMPUTING...</p>
      </div>
    </div>
  );
}

const severityConfig = {
  critical: { icon: AlertTriangle, color: "text-destructive", bg: "bg-destructive/10 border-destructive/30" },
  warning: { icon: AlertTriangle, color: "text-[hsl(var(--warning-amber))]", bg: "bg-[hsl(var(--warning-amber))]/10 border-[hsl(var(--warning-amber))]/30" },
  info: { icon: Info, color: "text-primary", bg: "bg-primary/10 border-primary/30" },
};

export default function InsightDashboardPage() {
  const { activeClient, fragments, sessions, commits, auditLogs, computeRCW, caseState, keyFindings, runFullAnalysis, analysisProgress, analysisStep } = useClient();
  const [activeTab, setActiveTab] = useState("findings");

  const rcwNodes = useMemo(() => computeRCW(), [fragments, sessions]);
  const matrix = useMemo(() => {
    if (!activeClient || fragments.length === 0) return null;
    return computeFeatureMatrix(fragments, sessions, commits, auditLogs, rcwNodes);
  }, [activeClient, fragments, sessions, commits, auditLogs, rcwNodes]);

  if (!activeClient) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <div className="text-center">
          <Gauge className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Select a client from Chamber Overview</p>
        </div>
      </div>
    );
  }

  // PROTOTYPE MODE: Always show analysis UI, with run button inline if not yet analyzed
  const needsAnalysis = caseState === "INGESTING" || caseState === "CREATED";

  // Show progress during analysis
  if (caseState === "ANALYZING") {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="max-w-md w-full space-y-6 text-center"
        >
          <div className="mx-auto h-16 w-16 rounded-full border-2 border-primary flex items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            >
              <Activity className="h-8 w-8 text-primary" />
            </motion.div>
          </div>
          <div>
            <h2 className="text-lg font-semibold">Forensic Analysis in Progress</h2>
            <p className="text-sm text-primary font-mono mt-2">{analysisStep}</p>
          </div>
          <Progress value={analysisProgress} className="h-2" />
          <p className="font-mono text-xs text-muted-foreground">{analysisProgress.toFixed(0)}% COMPLETE</p>
        </motion.div>
      </div>
    );
  }

  const avgResonance = rcwNodes.length > 0
    ? rcwNodes.reduce((s, n) => s + n.resonance, 0) / rcwNodes.length
    : 0;

  return (
    <div className="h-full p-4 space-y-4 overflow-auto">
      {/* Header with quick gauges */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <Gauge className="h-5 w-5 text-primary" />
            Forensic Insight Engine — {activeClient.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {sessions.length} sessions • {fragments.length} fragments • {commits.length} commits
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
            <span className="font-mono text-[10px] text-primary font-semibold">{caseState.replace("_", " ")}</span>
          </div>
          {/* Mini gauges */}
          {[
            { label: "RESONANCE", value: avgResonance, icon: TrendingUp },
            { label: "STABILITY", value: matrix?.stabilityIndex ?? 0, icon: Activity },
            { label: "ROBUSTNESS", value: Number(matrix?.features.find(f => f.id === "F14")?.value || 0), icon: Shield },
          ].map(g => (
            <div key={g.label} className="text-center">
              <div className="relative mx-auto h-12 w-12">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle cx="50" cy="50" r="38" fill="none" stroke="hsl(var(--border))" strokeWidth="5" />
                  <circle
                    cx="50" cy="50" r="38" fill="none"
                    stroke={g.value >= 0.7 ? "hsl(var(--primary))" : g.value >= 0.4 ? "hsl(var(--warning-amber))" : "hsl(var(--destructive))"}
                    strokeWidth="5" strokeLinecap="round"
                    strokeDasharray={`${g.value * 239} 239`}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[11px] font-bold font-mono">{g.value.toFixed(2)}</span>
                </div>
              </div>
              <span className="font-mono text-[8px] text-muted-foreground">{g.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Run analysis CTA for prototype mode */}
      {needsAnalysis && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">Forensic Analysis Available</p>
            <p className="text-xs text-muted-foreground">{fragments.length} fragments across {sessions.length} sessions ready for processing</p>
          </div>
          <button
            onClick={runFullAnalysis}
            disabled={fragments.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            Run Analysis
          </button>
        </div>
      )}

      {/* Tabbed content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="findings" className="gap-1.5 font-mono text-[11px]">
            <Zap className="h-3.5 w-3.5" /> Key Findings
          </TabsTrigger>
          <TabsTrigger value="topography" className="gap-1.5 font-mono text-[11px]">
            <Map className="h-3.5 w-3.5" /> Topography
          </TabsTrigger>
          <TabsTrigger value="health" className="gap-1.5 font-mono text-[11px]">
            <Gauge className="h-3.5 w-3.5" /> Case Health
          </TabsTrigger>
          <TabsTrigger value="shadow" className="gap-1.5 font-mono text-[11px]">
            <Fingerprint className="h-3.5 w-3.5" /> Shadow Graph
          </TabsTrigger>
          <TabsTrigger value="audit" className="gap-1.5 font-mono text-[11px]">
            <FileText className="h-3.5 w-3.5" /> Audit Trail
          </TabsTrigger>
          <TabsTrigger value="consensus" className="gap-1.5 font-mono text-[11px]">
            <Users className="h-3.5 w-3.5" /> Consensus
          </TabsTrigger>
        </TabsList>

        <TabsContent value="findings" className="mt-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Key Findings ({keyFindings.length})</h3>
              <button
                onClick={runFullAnalysis}
                className="text-xs text-primary hover:underline font-mono"
              >
                RE-RUN ANALYSIS
              </button>
            </div>
            {keyFindings.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Info className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No findings generated yet. Run analysis to surface insights.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {keyFindings.map((finding, i) => {
                  const cfg = severityConfig[finding.severity];
                  const Icon = cfg.icon;
                  return (
                    <motion.div
                      key={finding.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className={`rounded-lg border p-3 cursor-pointer hover:shadow-md transition-shadow ${cfg.bg}`}
                    >
                      <div className="flex items-start gap-3">
                        <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${cfg.color}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">{finding.title}</span>
                            {finding.featureId && (
                              <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-background/50 text-muted-foreground">
                                {finding.featureId}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">{finding.detail}</p>
                          {finding.coordinate && (
                            <span className="inline-block mt-1 font-mono text-[9px] text-primary">
                              📍 ({finding.coordinate.x.toFixed(0)}, {finding.coordinate.y.toFixed(0)}, {finding.coordinate.z.toFixed(0)})
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="topography" className="mt-4">
          <Suspense fallback={<TabLoader />}>
            <TopographyTab fragments={fragments} sessions={sessions} matrix={matrix} rcwNodes={rcwNodes} />
          </Suspense>
        </TabsContent>

        <TabsContent value="health" className="mt-4">
          <Suspense fallback={<TabLoader />}>
            <CaseHealthTab
              matrix={matrix}
              rcwNodes={rcwNodes}
              sessions={sessions}
              fragments={fragments}
              commits={commits}
              auditLogs={auditLogs}
            />
          </Suspense>
        </TabsContent>

        <TabsContent value="shadow" className="mt-4">
          <Suspense fallback={<TabLoader />}>
            <ShadowGraphTab />
          </Suspense>
        </TabsContent>

        <TabsContent value="audit" className="mt-4">
          <Suspense fallback={<TabLoader />}>
            <AuditTrailTab auditLogs={auditLogs} commits={commits} />
          </Suspense>
        </TabsContent>

        <TabsContent value="consensus" className="mt-4">
          <Suspense fallback={<TabLoader />}>
            {activeClient && (
              <CrossConsensusTab
                clientId={activeClient.id}
                subjectFragments={fragments}
                sessions={sessions}
              />
            )}
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}
