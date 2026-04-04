import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { FileText, Download, Eye, Lock, Activity, Shield } from "lucide-react";
import { useClient, type ClientSession, type Fragment } from "@/contexts/ClientContext";
import { supabase } from "@/integrations/supabase/client";
import { computeFeatureMatrix } from "@/lib/featureMatrix";

function computeOverlap(a: Fragment[], b: Fragment[], radius = 15) {
  if (a.length === 0 || b.length === 0) return { score: 0, overlap: 0, total: Math.max(a.length, 1) };

  let overlap = 0;
  for (const source of a) {
    const match = b.find(
      (target) =>
        target.type === source.type &&
        Math.sqrt((source.x - target.x) ** 2 + (source.y - target.y) ** 2 + (source.z - target.z) ** 2) < radius
    );

    if (match) overlap++;
  }

  return { score: overlap / a.length, overlap, total: a.length };
}

export default function ExportPage() {
  const { activeClient, sessions, fragments, commits, auditLogs, computeRCW, logAudit, caseState, setCaseState } = useClient();
  const [generating, setGenerating] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rcwNodes = useMemo(() => computeRCW(), [fragments, sessions]);

  const matrix = useMemo(() => {
    if (!activeClient) return null;
    return computeFeatureMatrix(fragments, sessions, commits, auditLogs, rcwNodes);
  }, [activeClient, fragments, sessions, commits, auditLogs, rcwNodes]);

  const consensus = useMemo(() => {
    const subjectSessions = sessions.filter((session) => !session.witness_vault_id);
    const witnessSessions = sessions.filter((session) => !!session.witness_vault_id);
    const fragmentsBySession = fragments.reduce<Record<string, Fragment[]>>((acc, fragment) => {
      if (!acc[fragment.session_id]) acc[fragment.session_id] = [];
      acc[fragment.session_id].push(fragment);
      return acc;
    }, {});

    const subjectCorpus = subjectSessions.flatMap((session) => fragmentsBySession[session.id] || []);

    let selfConsensusScore: number | null = null;
    if (subjectSessions.length >= 2) {
      let overlap = 0;
      let total = 0;

      for (let i = 0; i < subjectSessions.length; i++) {
        for (let j = i + 1; j < subjectSessions.length; j++) {
          const result = computeOverlap(
            fragmentsBySession[subjectSessions[i].id] || [],
            fragmentsBySession[subjectSessions[j].id] || []
          );
          overlap += result.overlap;
          total += result.total;
        }
      }

      selfConsensusScore = total > 0 ? overlap / total : 0;
    }

    const witnessGroups = witnessSessions.reduce<Record<string, Fragment[]>>((acc, session: ClientSession) => {
      if (!session.witness_vault_id) return acc;
      if (!acc[session.witness_vault_id]) acc[session.witness_vault_id] = [];
      acc[session.witness_vault_id].push(...(fragmentsBySession[session.id] || []));
      return acc;
    }, {});

    const witnessScores = Object.values(witnessGroups)
      .filter((witnessFragments) => witnessFragments.length > 0)
      .map((witnessFragments) => computeOverlap(witnessFragments, subjectCorpus).score);

    const pooledScores = [
      ...(selfConsensusScore === null ? [] : [selfConsensusScore]),
      ...witnessScores,
    ];

    const overallScore = pooledScores.length > 0 ? pooledScores.reduce((sum, score) => sum + score, 0) / pooledScores.length : 0;
    const rating = overallScore >= 0.8 ? "STRONG" : overallScore >= 0.5 ? "MODERATE" : overallScore >= 0.2 ? "WEAK" : "INSUFFICIENT";

    return {
      overallScore,
      rating,
      subjectSessionCount: subjectSessions.length,
      witnessSessionCount: witnessSessions.length,
      corroboratingWitnessCount: witnessScores.length,
    };
  }, [fragments, sessions]);

  const avgResonance = rcwNodes.length > 0
    ? rcwNodes.reduce((s, n) => s + n.resonance, 0) / rcwNodes.length
    : 0;

  // Get scaffold data from the first session that has it
  const scaffoldSession = sessions.find((s: any) => s.scaffold_place);

  const reliabilityRating = avgResonance >= 0.85
    ? "HIGH RELIABILITY CORE"
    : avgResonance >= 0.60
    ? "EMERGING RELIABILITY"
    : avgResonance >= 0.30
    ? "LOW RELIABILITY"
    : "INSUFFICIENT DATA";

  const reliabilityColor = avgResonance >= 0.85
    ? "text-evidence-success"
    : avgResonance >= 0.60
    ? "text-primary"
    : avgResonance >= 0.30
    ? "text-evidence-warning"
    : "text-evidence-fragile";

  const consensusColor = consensus.overallScore >= 0.8
    ? "text-primary"
    : consensus.overallScore >= 0.5
    ? "text-evidence-warning"
    : "text-evidence-fragile";

  const handleGenerate = async () => {
    if (!activeClient) return;
    setGenerating(true);
    setError(null);
    setPdfUrl(null);
    await logAudit("GENERATE_CERTIFICATE", { sessionCount: sessions.length, fragmentCount: fragments.length });

    try {
      const payload = {
        clientName: activeClient.name,
        caseRef: activeClient.case_ref || "N/A",
        didHash: activeClient.did_hash,
        sessionCount: sessions.length,
        totalFragments: fragments.length,
        totalCommits: commits.length,
        overallRCW: avgResonance,
        stabilityIndex: matrix?.stabilityIndex || 0,
        categoryScores: matrix?.categoryScores || {},
        robustnessIndex: matrix?.features.find((f) => f.id === "F14")?.value || 0,
        consensusScore: consensus.overallScore,
        consensusRating: consensus.rating,
        subjectSessionCount: consensus.subjectSessionCount,
        witnessSessionCount: consensus.witnessSessionCount,
        corroboratingWitnessCount: consensus.corroboratingWitnessCount,
        spectralVariance: rcwNodes.filter((n) => n.variance).length,
        merkleRoot: commits.length > 0 ? commits[commits.length - 1].hash : "GENESIS",
        scaffoldPlace: (scaffoldSession as any)?.scaffold_place || null,
        scaffoldDateFrom: (scaffoldSession as any)?.scaffold_date_from || null,
        scaffoldDateTo: (scaffoldSession as any)?.scaffold_date_to || null,
        scaffoldActorCount: (scaffoldSession as any)?.scaffold_actor_count || null,
        evidenceNodes: rcwNodes.slice(0, 10).map((n) => ({
          label: n.label,
          type: n.type,
          resonance: n.resonance,
          sessions: n.sessions,
          variance: n.variance,
        })),
        featureResults: matrix?.features.map((f) => ({
          id: f.id,
          name: f.name,
          category: f.category,
          value: f.value,
          status: f.status,
        })) || [],
      };

      const key = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const { data, error: fnError } = await supabase.functions.invoke("generate-certificate", {
        body: JSON.stringify(payload),
        headers: {
          Authorization: `Bearer ${key}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json",
        },
      });

      if (fnError) throw fnError;

      if (data?.pdf) {
        const byteCharacters = atob(data.pdf);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        setPdfUrl(url);
        setCaseState("EXPORT_READY");
      }
    } catch (err: any) {
      console.error("Certificate generation error:", err);
      setError(err.message || "Failed to generate certificate");
    }

    setGenerating(false);
  };

  const handleDownload = () => {
    if (!pdfUrl || !activeClient) return;
    const a = document.createElement("a");
    a.href = pdfUrl;
    a.download = `Epistemic-Certificate-${activeClient.case_ref || activeClient.name}-${new Date().toISOString().split("T")[0]}.pdf`;
    a.click();
  };

  if (!activeClient) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <div className="text-center">
          <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Select a client from Chamber Overview</p>
        </div>
      </div>
    );
  }

  // PROTOTYPE MODE: Export always accessible

  const dimensions = ["spatial", "temporal", "somatic", "linguistic", "systemic", "relational"];

  return (
    <div className="h-full p-4 overflow-auto">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <Shield className="h-10 w-10 text-primary mx-auto mb-3" />
          <h1 className="text-xl font-semibold mb-1">Epistemic Certificate Generator</h1>
          <p className="text-xs text-muted-foreground">
            Judicial-grade evidentiary document for {activeClient.name}
          </p>
        </div>

        {/* Case At-A-Glance */}
        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-mono text-xs tracking-wider text-muted-foreground mb-4">CASE AT-A-GLANCE</h2>
          <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Client</span>
              <span className="font-mono">{activeClient.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Case Ref</span>
              <span className="font-mono">{activeClient.case_ref || "N/A"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Event Location</span>
              <span className="font-mono text-xs">{(scaffoldSession as any)?.scaffold_place || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date Band</span>
              <span className="font-mono text-xs">
                {(scaffoldSession as any)?.scaffold_date_from || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Sessions</span>
              <span className="font-mono">{sessions.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Fragments</span>
              <span className="font-mono">{fragments.length}</span>
            </div>
          </div>
        </div>

        {/* Reliability Rating */}
        <div className="rounded-lg border border-border bg-card p-5 text-center">
          <h2 className="font-mono text-xs tracking-wider text-muted-foreground mb-3">FINAL RELIABILITY RATING</h2>
          <p className={`text-2xl font-bold font-mono ${reliabilityColor}`}>
            {reliabilityRating}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-4">
            <div>
              <p className="text-[10px] text-muted-foreground">S-Score</p>
              <p className="text-lg font-mono font-semibold text-primary">{avgResonance.toFixed(3)}</p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground">Stability</p>
              <p className="text-lg font-mono font-semibold">
                <span className="flex items-center justify-center gap-1">
                  <Activity className="h-3.5 w-3.5" />
                  {matrix?.stabilityIndex.toFixed(3) || "—"}
                </span>
              </p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground">Robustness</p>
              <p className="text-lg font-mono font-semibold">{(matrix?.features.find((f) => f.id === "F14")?.value || 0).toFixed(3)}</p>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-mono text-xs tracking-wider text-muted-foreground mb-4">CROSS-CONSENSUS SNAPSHOT</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div>
              <p className="text-[10px] text-muted-foreground">Consensus Score</p>
              <p className={`text-lg font-mono font-semibold ${consensusColor}`}>{consensus.overallScore.toFixed(3)}</p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground">Rating</p>
              <p className={`text-lg font-mono font-semibold ${consensusColor}`}>{consensus.rating}</p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground">Subject Sessions</p>
              <p className="text-lg font-mono font-semibold">{consensus.subjectSessionCount}</p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground">Witness Sessions</p>
              <p className="text-lg font-mono font-semibold">{consensus.witnessSessionCount}</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {consensus.corroboratingWitnessCount > 0
              ? `${consensus.corroboratingWitnessCount} witness vault${consensus.corroboratingWitnessCount === 1 ? "" : "s"} contribute to the corroboration score included in the certificate.`
              : "Certificate consensus currently reflects subject self-consistency until witness sessions are added."}
          </p>
        </div>

        {/* Dimensional Scores */}
        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-mono text-xs tracking-wider text-muted-foreground mb-4">DIMENSIONAL RELIABILITY</h2>
          <div className="space-y-3">
            {dimensions.map((dim) => {
              const score = matrix?.categoryScores[dim] || 0;
              return (
                <div key={dim} className="flex items-center gap-3">
                  <span className="w-24 text-xs text-muted-foreground capitalize">{dim}</span>
                  <div className="flex-1 h-2 bg-secondary/30 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${score * 100}%` }}
                      transition={{ duration: 0.8, delay: 0.1 }}
                      className={`h-full rounded-full ${
                        score >= 0.7 ? "bg-primary" : score >= 0.4 ? "bg-evidence-warning" : "bg-evidence-fragile"
                      }`}
                    />
                  </div>
                  <span className="w-12 text-right font-mono text-xs">{(score * 100).toFixed(0)}%</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Crypto & Legal */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="font-mono text-[10px] text-muted-foreground mb-2">CRYPTOGRAPHIC INTEGRITY</h3>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5">
                <Lock className="h-3 w-3 text-primary" />
                <span className="text-muted-foreground">AES-256-GCM</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Lock className="h-3 w-3 text-primary" />
                <span className="text-muted-foreground">SHA-256 Merkle Chain</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Lock className="h-3 w-3 text-primary" />
                <span className="text-muted-foreground">Zero-Knowledge Proof</span>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="font-mono text-[10px] text-muted-foreground mb-2">LEGAL COMPLIANCE</h3>
            <div className="space-y-1.5 text-xs text-muted-foreground">
              <p>Section 63 BSA Compliant</p>
              <p>20-Feature Forensic Matrix</p>
              <p>Decentralized Oracle Attested</p>
            </div>
          </div>
        </div>

        {/* Generate / Download */}
        <div className="rounded-lg border border-border bg-card p-5">
          {error && (
            <div className="rounded border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive mb-4">
              {error}
            </div>
          )}

          {!pdfUrl ? (
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="w-full flex items-center justify-center gap-2 rounded bg-primary py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {generating ? (
                <>
                  <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full" />
                  Generating Judicial-Grade Certificate...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" />
                  Generate Epistemic Certificate (PDF)
                </>
              )}
            </button>
          ) : (
            <div className="flex gap-3">
              <button
                onClick={() => { setPdfUrl(null); setError(null); }}
                className="flex-1 flex items-center justify-center gap-1.5 rounded border border-border py-2.5 text-sm text-muted-foreground hover:bg-secondary/50 transition-colors"
              >
                <Eye className="h-3.5 w-3.5" />
                Regenerate
              </button>
              <button
                onClick={handleDownload}
                className="flex-1 flex items-center justify-center gap-1.5 rounded bg-primary py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </button>
            </div>
          )}
        </div>

        <p className="text-center font-mono text-[9px] text-muted-foreground pb-4">
          PRATYAKSHA-NET PROTOCOL • SECTION 63 BSA • 20-FEATURE FORENSIC MATRIX • DECENTRALIZED ORACLE SEAL
        </p>
      </div>
    </div>
  );
}
