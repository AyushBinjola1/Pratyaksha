import { useEffect, useRef, useState, useCallback } from "react";
import type { Fragment, ClientSession, Commit, AuditLog } from "@/contexts/ClientContext";
import type { FeatureMatrixOutput } from "@/lib/featureMatrix";

export function useFeatureWorker() {
  const workerRef = useRef<Worker | null>(null);
  const [matrixResult, setMatrixResult] = useState<FeatureMatrixOutput | null>(null);
  const [consensusResult, setConsensusResult] = useState<{ score: number; overlap: number; total: number } | null>(null);
  const [computing, setComputing] = useState(false);

  useEffect(() => {
    workerRef.current = new Worker(
      new URL("../workers/featureMatrixWorker.ts", import.meta.url),
      { type: "module" }
    );

    workerRef.current.onmessage = (e: MessageEvent) => {
      const { type, payload } = e.data;
      if (type === "featureMatrixResult") {
        setMatrixResult(payload);
        setComputing(false);
      }
      if (type === "consensusResult") {
        setConsensusResult(payload);
      }
    };

    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  const computeMatrix = useCallback((
    fragments: Fragment[],
    sessions: ClientSession[],
    commits: Commit[],
    auditLogs: AuditLog[],
    rcwNodes: any[]
  ) => {
    if (!workerRef.current) return;
    setComputing(true);
    workerRef.current.postMessage({
      type: "computeFeatureMatrix",
      payload: { fragments, sessions, commits, auditLogs, rcwNodes },
    });
  }, []);

  const computeConsensus = useCallback((
    subjectFragments: Fragment[],
    witnessFragments: Fragment[]
  ) => {
    if (!workerRef.current) return;
    workerRef.current.postMessage({
      type: "computeConsensus",
      payload: { subjectFragments, witnessFragments },
    });
  }, []);

  return { matrixResult, consensusResult, computing, computeMatrix, computeConsensus };
}
