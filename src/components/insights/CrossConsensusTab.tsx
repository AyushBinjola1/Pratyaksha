import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Users, Shield, Activity, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Fragment, ClientSession } from "@/contexts/ClientContext";

interface WitnessVault {
  id: string;
  client_id: string;
  witness_name: string;
  witness_type: string;
  did_hash: string;
}

interface Props {
  clientId: string;
  subjectFragments: Fragment[];
  sessions: ClientSession[];
}

function computeOverlap(a: Fragment[], b: Fragment[], radius = 15): { score: number; overlap: number; total: number } {
  if (a.length === 0 || b.length === 0) return { score: 0, overlap: 0, total: Math.max(a.length, 1) };
  let overlap = 0;
  let total = 0;
  for (const fa of a) {
    total++;
    const match = b.find(
      (fb) => fb.type === fa.type && Math.sqrt((fa.x - fb.x) ** 2 + (fa.y - fb.y) ** 2 + (fa.z - fb.z) ** 2) < radius
    );
    if (match) overlap++;
  }
  return { score: total > 0 ? overlap / total : 0, overlap, total };
}

export default function CrossConsensusTab({ clientId, subjectFragments, sessions }: Props) {
  const [witnesses, setWitnesses] = useState<WitnessVault[]>([]);
  const [witnessFragmentMap, setWitnessFragmentMap] = useState<Record<string, Fragment[]>>({});
  const [loading, setLoading] = useState(true);

  // Separate subject sessions from witness sessions
  const subjectSessions = useMemo(() => sessions.filter(s => !s.witness_vault_id), [sessions]);
  const witnessSessions = useMemo(() => sessions.filter(s => !!s.witness_vault_id), [sessions]);

  // Subject fragments only (from non-witness sessions)
  const subjectSessionIds = useMemo(() => new Set(subjectSessions.map(s => s.id)), [subjectSessions]);
  const pureSubjectFragments = useMemo(
    () => subjectFragments.filter(f => subjectSessionIds.has(f.session_id)),
    [subjectFragments, subjectSessionIds]
  );

  useEffect(() => {
    (async () => {
      setLoading(true);
      // Load witness vaults
      const { data: wData } = await (supabase.from("witness_vaults") as any)
        .select("*")
        .eq("client_id", clientId);
      const wList = (wData || []) as WitnessVault[];
      setWitnesses(wList);

      // Load fragments for witness sessions
      const wSessionIds = witnessSessions.map(s => s.id);
      if (wSessionIds.length > 0) {
        const { data: wFrags } = await (supabase.from("fragments") as any)
          .select("*")
          .in("session_id", wSessionIds);
        
        // Group by witness_vault_id
        const map: Record<string, Fragment[]> = {};
        for (const frag of (wFrags || [])) {
          const session = witnessSessions.find(s => s.id === frag.session_id);
          if (session?.witness_vault_id) {
            if (!map[session.witness_vault_id]) map[session.witness_vault_id] = [];
            map[session.witness_vault_id].push(frag as Fragment);
          }
        }
        setWitnessFragmentMap(map);
      }
      setLoading(false);
    })();
  }, [clientId, witnessSessions]);

  // Self-consensus: compare subject fragments across subject sessions
  const selfConsensus = useMemo(() => {
    if (subjectSessions.length < 2) return null;
    const bySession: Record<string, Fragment[]> = {};
    for (const f of pureSubjectFragments) {
      if (!bySession[f.session_id]) bySession[f.session_id] = [];
      bySession[f.session_id].push(f);
    }
    const sessionKeys = Object.keys(bySession);
    if (sessionKeys.length < 2) return null;

    let totalOverlap = 0;
    let totalPairs = 0;
    const pairScores: { s1: string; s2: string; score: number; overlap: number; total: number }[] = [];

    for (let i = 0; i < sessionKeys.length; i++) {
      for (let j = i + 1; j < sessionKeys.length; j++) {
        const result = computeOverlap(bySession[sessionKeys[i]], bySession[sessionKeys[j]]);
        totalOverlap += result.overlap;
        totalPairs += result.total;
        pairScores.push({ s1: sessionKeys[i].slice(0, 6), s2: sessionKeys[j].slice(0, 6), ...result });
      }
    }

    return { overall: totalPairs > 0 ? totalOverlap / totalPairs : 0, totalOverlap, totalPairs, pairScores };
  }, [pureSubjectFragments, subjectSessions]);

  // Cross-witness consensus: compare each witness's fragments against subject
  const witnessConsensus = useMemo(() => {
    return witnesses.map((w) => {
      const wFrags = witnessFragmentMap[w.id] || [];
      const result = computeOverlap(wFrags, pureSubjectFragments);
      return { witness: w, fragments: wFrags, ...result };
    });
  }, [witnesses, witnessFragmentMap, pureSubjectFragments]);

  // Overall score: weighted average of self-consensus + witness consensus
  const overallScore = useMemo(() => {
    const scores: number[] = [];
    if (selfConsensus) scores.push(selfConsensus.overall);
    witnessConsensus.forEach(wc => { if (wc.fragments.length > 0) scores.push(wc.score); });
    return scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  }, [selfConsensus, witnessConsensus]);

  const rating = overallScore >= 0.8 ? "STRONG" : overallScore >= 0.5 ? "MODERATE" : overallScore >= 0.2 ? "WEAK" : "INSUFFICIENT";
  const ratingColor = overallScore >= 0.8 ? "text-primary" : overallScore >= 0.5 ? "text-evidence-warning" : "text-evidence-fragile";

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-6 w-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Overall Consensus Gauge */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="h-4 w-4 text-primary" />
          <span className="font-mono text-xs tracking-wider text-muted-foreground">
            CROSS-WITNESS CONSENSUS ENGINE (F19)
          </span>
        </div>
        <div className="flex items-center gap-6">
          <div className="relative h-28 w-28 shrink-0">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="hsl(var(--secondary))" strokeWidth="8" />
              <motion.circle
                cx="50" cy="50" r="42" fill="none"
                stroke={overallScore >= 0.8 ? "hsl(var(--primary))" : overallScore >= 0.5 ? "hsl(var(--warning-amber))" : "hsl(var(--evidence-fragile))"}
                strokeWidth="8" strokeLinecap="round"
                strokeDasharray={`${overallScore * 264} 264`}
                initial={{ strokeDasharray: "0 264" }}
                animate={{ strokeDasharray: `${overallScore * 264} 264` }}
                transition={{ duration: 1.2, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-2xl font-bold font-mono ${ratingColor}`}>{(overallScore * 100).toFixed(0)}%</span>
              <span className="font-mono text-[8px] text-muted-foreground">CONSENSUS</span>
            </div>
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <span className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${ratingColor} bg-secondary`}>{rating}</span>
              <span className="font-mono text-[10px] text-muted-foreground">CORROBORATION RATING</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {overallScore >= 0.8
                ? "Strong spatial and sensory overlap across sessions and witnesses indicates high factual consistency."
                : overallScore >= 0.5
                ? "Moderate overlap detected. Core sensory clusters align but peripheral details vary."
                : overallScore >= 0.2
                ? "Weak consensus. Significant spatial drift — may indicate memory reconstruction or differing perspectives."
                : "Insufficient data for consensus analysis. More sessions or witness fragments needed."}
            </p>
            <div className="flex gap-4 font-mono text-[10px] text-muted-foreground">
              <span>Subject Sessions: {subjectSessions.length}</span>
              <span>Witness Sessions: {witnessSessions.length}</span>
              <span>Witnesses: {witnesses.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Subject Self-Consensus */}
      {selfConsensus && selfConsensus.pairScores.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Shield className="h-4 w-4 text-primary" />
            <span className="font-mono text-xs tracking-wider text-muted-foreground">
              SUBJECT SELF-CONSENSUS — SESSION-PAIR OVERLAP
            </span>
          </div>
          <div className="space-y-2">
            {selfConsensus.pairScores.map((pair, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="flex items-center gap-3">
                <span className="font-mono text-[10px] text-muted-foreground w-28 shrink-0">S:{pair.s1} ↔ S:{pair.s2}</span>
                <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full ${pair.score >= 0.7 ? "bg-primary" : pair.score >= 0.4 ? "bg-evidence-warning" : "bg-evidence-fragile"}`}
                    initial={{ width: 0 }} animate={{ width: `${pair.score * 100}%` }}
                    transition={{ duration: 0.8, delay: i * 0.08 }}
                  />
                </div>
                <span className={`font-mono text-xs font-bold w-12 text-right ${pair.score >= 0.7 ? "text-primary" : pair.score >= 0.4 ? "text-evidence-warning" : "text-evidence-fragile"}`}>
                  {(pair.score * 100).toFixed(0)}%
                </span>
                <span className="font-mono text-[9px] text-muted-foreground w-16">{pair.overlap}/{pair.total}</span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Cross-Witness Comparison */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="h-4 w-4 text-primary" />
          <span className="font-mono text-xs tracking-wider text-muted-foreground">
            WITNESS vs. SUBJECT SPATIAL CORROBORATION
          </span>
        </div>
        {witnessConsensus.length > 0 ? (
          <div className="space-y-3">
            {witnessConsensus.map((wc, i) => (
              <motion.div
                key={wc.witness.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className={`rounded-lg border p-3 ${
                  wc.fragments.length === 0
                    ? "border-border bg-secondary/10"
                    : wc.score >= 0.7
                    ? "border-primary/20 bg-primary/5"
                    : wc.score >= 0.4
                    ? "border-evidence-warning/20 bg-evidence-warning/5"
                    : "border-evidence-fragile/20 bg-evidence-fragile/5"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="text-sm font-medium">{wc.witness.witness_name}</span>
                    <span className="ml-2 rounded bg-secondary/40 px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground">{wc.witness.witness_type}</span>
                  </div>
                  {wc.fragments.length > 0 ? (
                    <span className={`font-mono text-lg font-bold ${
                      wc.score >= 0.7 ? "text-primary" : wc.score >= 0.4 ? "text-evidence-warning" : "text-evidence-fragile"
                    }`}>
                      {(wc.score * 100).toFixed(0)}%
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] text-muted-foreground">NO DATA</span>
                  )}
                </div>
                {wc.fragments.length > 0 ? (
                  <>
                    <div className="h-2 rounded-full bg-secondary overflow-hidden mb-1">
                      <motion.div
                        className={`h-full rounded-full ${
                          wc.score >= 0.7 ? "bg-primary" : wc.score >= 0.4 ? "bg-evidence-warning" : "bg-evidence-fragile"
                        }`}
                        initial={{ width: 0 }}
                        animate={{ width: `${wc.score * 100}%` }}
                        transition={{ duration: 1, delay: i * 0.1 }}
                      />
                    </div>
                    <div className="flex gap-4 font-mono text-[9px] text-muted-foreground">
                      <span>{wc.fragments.length} fragments</span>
                      <span>{wc.overlap}/{wc.total} matched</span>
                      <span>15-unit radius</span>
                    </div>
                  </>
                ) : (
                  <p className="text-[10px] text-muted-foreground">
                    Record a witness session to enable cross-comparison. Go to Ingestion → select this witness → record testimony.
                  </p>
                )}
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-muted-foreground">
            <Users className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-xs">No witness vaults registered for this case</p>
            <p className="text-[10px] mt-1">Add witnesses from the Case Folder to enable cross-witness consensus</p>
          </div>
        )}
      </div>

      {/* Methodology */}
      <div className="rounded border border-border bg-secondary/10 px-4 py-3">
        <p className="font-mono text-[9px] text-muted-foreground leading-relaxed">
          <span className="text-primary">METHODOLOGY:</span> Consensus scoring uses a 15-unit spatial radius with 3D Euclidean distance.
          Fragments are matched by type (sound↔sound, haptic↔haptic) and proximity. Self-consensus compares subject sessions pairwise.
          Cross-witness consensus compares each witness's fragments against the combined subject corpus.
          A score ≥80% indicates strong factual consistency per the RCW framework. All computations are deterministic and auditable.
        </p>
      </div>
    </div>
  );
}
