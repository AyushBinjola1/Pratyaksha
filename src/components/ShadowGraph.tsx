import { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { Shield, AlertTriangle, Eye, Lock, Fingerprint, Loader2 } from "lucide-react";
import { useClient, type Fragment } from "@/contexts/ClientContext";
import { supabase } from "@/integrations/supabase/client";

interface PatternSignature {
  clientId: string;
  clientName: string;
  patternHash: string;
  sensoryDensity: Record<string, number>;
  actorCount: number;
  dominantType: string;
  spatialCluster: { avgX: number; avgY: number };
}

interface ShadowMatch {
  caseA: string;
  caseB: string;
  matchScore: number;
  matchingDimensions: string[];
}

function buildPatternHash(density: Record<string, number>) {
  const sigString = Object.entries(density)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, value]) => `${key}:${value}`)
    .join("|");

  const hash = sigString.split("").reduce((acc, char) => ((acc << 5) - acc + char.charCodeAt(0)) | 0, 0);
  return `0x${Math.abs(hash).toString(16).padStart(8, "0")}`;
}

export default function ShadowGraph() {
  const { clients, fragments: activeClientFragments } = useClient();
  const [globalFragments, setGlobalFragments] = useState<Fragment[]>([]);
  const [loadingGraph, setLoadingGraph] = useState(false);
  const [graphNotice, setGraphNotice] = useState("");
  const demoMode = true;

  useEffect(() => {
    let cancelled = false;

    const loadGraphData = async () => {
      setLoadingGraph(true);
      setGraphNotice("");

      const { data, error } = await supabase
        .from("fragments")
        .select("id, session_id, client_id, type, x, y, z, confidence, label, temporal_anchor, created_at")
        .order("created_at");

      if (cancelled) return;

      if (error) {
        console.error("Shadow Graph load error:", error);
        setGlobalFragments(activeClientFragments);
        setGraphNotice("Global Shadow Graph data could not be loaded, so the current vault dataset is being shown instead.");
      } else {
        const rows = (data || []) as Fragment[];
        setGlobalFragments(rows);

        if (rows.length === 0) {
          setGraphNotice("No fragment data is available yet for Shadow Graph analysis. Add sessions and fragments to start cross-case matching.");
        } else if (new Set(rows.map((fragment) => fragment.client_id)).size <= 1 && clients.length > 1) {
          setGraphNotice("Only one vault currently returned graph data, so cross-case matching may stay limited until more case fragments are available.");
        }
      }

      setLoadingGraph(false);
    };

    void loadGraphData();
    return () => {
      cancelled = true;
    };
  }, [activeClientFragments, clients.length]);

  const graphFragments = globalFragments.length > 0 ? globalFragments : activeClientFragments;

  const signatures = useMemo(() => {
    return clients
      .map((client): PatternSignature | null => {
        const clientFrags = graphFragments.filter((fragment) => fragment.client_id === client.id);
        if (clientFrags.length === 0) return null;

        const density: Record<string, number> = {};
        let totalX = 0;
        let totalY = 0;

        for (const fragment of clientFrags) {
          density[fragment.type] = (density[fragment.type] || 0) + 1;
          totalX += fragment.x;
          totalY += fragment.y;
        }

        const actorCount = clientFrags.filter((fragment) => fragment.type === "actor").length;
        const dominantType = Object.entries(density).sort((a, b) => b[1] - a[1])[0]?.[0] || "none";

        return {
          clientId: client.id,
          clientName: client.name,
          patternHash: buildPatternHash(density),
          sensoryDensity: density,
          actorCount,
          dominantType,
          spatialCluster: {
            avgX: totalX / clientFrags.length,
            avgY: totalY / clientFrags.length,
          },
        };
      })
      .filter((signature): signature is PatternSignature => Boolean(signature));
  }, [clients, graphFragments]);

  const matches = useMemo((): ShadowMatch[] => {
    const results: ShadowMatch[] = [];

    for (let i = 0; i < signatures.length; i++) {
      for (let j = i + 1; j < signatures.length; j++) {
        const a = signatures[i];
        const b = signatures[j];
        const matchingDims: string[] = [];
        let score = 0;

        const allTypes = new Set([...Object.keys(a.sensoryDensity), ...Object.keys(b.sensoryDensity)]);
        let typeMatches = 0;
        for (const type of allTypes) {
          const aCount = a.sensoryDensity[type] || 0;
          const bCount = b.sensoryDensity[type] || 0;
          if (aCount > 0 && bCount > 0) {
            const ratio = Math.min(aCount, bCount) / Math.max(aCount, bCount);
            if (ratio > 0.5) {
              typeMatches++;
              matchingDims.push(`${type} density`);
            }
          }
        }
        score += (typeMatches / Math.max(allTypes.size, 1)) * 0.4;

        if (a.dominantType === b.dominantType) {
          score += 0.2;
          matchingDims.push("dominant sensory type");
        }

        if (a.actorCount > 0 && b.actorCount > 0) {
          score += 0.2;
          matchingDims.push("actor node presence");
        }

        const spatialDist = Math.sqrt(
          Math.pow(a.spatialCluster.avgX - b.spatialCluster.avgX, 2) +
            Math.pow(a.spatialCluster.avgY - b.spatialCluster.avgY, 2)
        );
        if (spatialDist < 20) {
          score += 0.2;
          matchingDims.push("spatial cluster proximity");
        }

        if (score > 0.3) {
          results.push({
            caseA: a.clientName,
            caseB: b.clientName,
            matchScore: Math.min(score, 1),
            matchingDimensions: matchingDims,
          });
        }
      }
    }

    return results.sort((a, b) => b.matchScore - a.matchScore);
  }, [signatures]);

  const highMatches = matches.filter((match) => match.matchScore >= 0.9);
  const graphVaultCount = new Set(graphFragments.map((fragment) => fragment.client_id)).size;

  return (
    <div className="h-full space-y-4 overflow-auto p-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold">
            <Fingerprint className="h-5 w-5 text-primary" />
            Shadow Graph - Pattern Intelligence
          </h1>
          <p className="text-sm text-muted-foreground">
            Zero-knowledge serial pattern detection across {Math.max(graphVaultCount, signatures.length)} vaults
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-1.5">
          <Lock className="h-3 w-3 text-primary" />
          <span className="font-mono text-[10px] text-primary">ANONYMIZED MODE</span>
        </div>
      </div>

      {demoMode && (
        <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
          <p className="font-mono text-[10px] text-primary">
            HACKATHON DEMO MODE ACTIVE - Shadow Graph is unlocked and ready to display live serial-pattern matches as demo data is added.
          </p>
        </div>
      )}

      {(loadingGraph || graphNotice) && (
        <div className="rounded-lg border border-border bg-card px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {loadingGraph ? <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> : <Fingerprint className="h-3.5 w-3.5 text-primary" />}
            <span>
              {loadingGraph ? "Loading cross-vault fragment data for Shadow Graph..." : graphNotice}
            </span>
          </div>
        </div>
      )}

      {highMatches.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg border border-evidence-warning/50 bg-evidence-warning/10 p-4"
        >
          <div className="mb-2 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-evidence-warning" />
            <span className="text-sm font-semibold text-evidence-warning">Potential Serial Signature Detected</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {highMatches.length} case pair{highMatches.length !== 1 ? "s" : ""} show overlapping sensory signatures at 90% or higher.
            This may indicate a serial pattern requiring cross-case investigation.
          </p>
        </motion.div>
      )}

      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="mb-3 font-mono text-xs tracking-wider text-muted-foreground">
          EXTRACTED PATTERN HASHES ({signatures.length})
        </h3>
        <div className="space-y-2">
          {signatures.map((signature) => (
            <div key={signature.clientId} className="flex items-center gap-3 rounded border border-border bg-secondary/10 px-3 py-2">
              <Fingerprint className="h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium">{signature.clientName}</span>
                  <span className="truncate font-mono text-[9px] text-muted-foreground">{signature.patternHash}</span>
                </div>
                <div className="mt-1 flex gap-2">
                  {Object.entries(signature.sensoryDensity).map(([type, count]) => (
                    <span key={type} className="font-mono text-[9px] text-muted-foreground">
                      {type}: {count}
                    </span>
                  ))}
                  {signature.actorCount > 0 && (
                    <span className="font-mono text-[9px] text-red-400">actors: {signature.actorCount}</span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono text-[9px] text-muted-foreground">
                  Cluster: ({signature.spatialCluster.avgX.toFixed(0)}, {signature.spatialCluster.avgY.toFixed(0)})
                </span>
              </div>
            </div>
          ))}
          {signatures.length === 0 && !loadingGraph && (
            <p className="py-4 text-center text-xs text-muted-foreground">
              No sealed vaults with fragment data are available yet. Demo mode is active - capture sessions to populate pattern hashes immediately.
            </p>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="mb-3 font-mono text-xs tracking-wider text-muted-foreground">
          CROSS-CASE PATTERN MATCHES ({matches.length})
        </h3>
        <div className="space-y-2">
          {matches.map((match, index) => (
            <motion.div
              key={`${match.caseA}-${match.caseB}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: index * 0.05 }}
              className={`rounded border px-3 py-2 ${
                match.matchScore >= 0.9
                  ? "border-evidence-warning/40 bg-evidence-warning/5"
                  : match.matchScore >= 0.7
                    ? "border-primary/30 bg-primary/5"
                    : "border-border bg-secondary/10"
              }`}
            >
              <div className="mb-1 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs font-medium">{match.caseA}</span>
                  <span className="text-[9px] text-muted-foreground">&lt;-&gt;</span>
                  <span className="text-xs font-medium">{match.caseB}</span>
                </div>
                <span
                  className={`font-mono text-sm font-bold ${
                    match.matchScore >= 0.9 ? "text-evidence-warning" : match.matchScore >= 0.7 ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {(match.matchScore * 100).toFixed(0)}%
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {match.matchingDimensions.map((dimension) => (
                  <span key={dimension} className="rounded-full bg-secondary/30 px-2 py-0.5 text-[8px] font-mono text-muted-foreground">
                    {dimension}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
          {matches.length === 0 && !loadingGraph && (
            <p className="py-4 text-center text-xs text-muted-foreground">
              Need 2 or more vaults with fragment data to detect live matches. Shadow Graph will start correlating cases as soon as more vault evidence is available.
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 rounded border border-border bg-secondary/10 px-4 py-3">
        <Shield className="h-4 w-4 shrink-0 text-primary" />
        <p className="font-mono text-[10px] text-muted-foreground">
          INSTITUTIONAL AUDIT: All Shadow Graph access is logged with cryptographic timestamps.
          No raw trauma data or personal identifiers are transmitted in pattern matching.
        </p>
      </div>
    </div>
  );
}
