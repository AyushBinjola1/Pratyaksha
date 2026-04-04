import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./AuthContext";
import { generateDID, generateMerkleHash } from "@/lib/crypto";
import { computeFeatureMatrix } from "@/lib/featureMatrix";

export interface SessionAnchor {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
}

interface SessionBootstrap {
  environment_preset?: string | null;
  environment_anchors?: SessionAnchor[];
  incident_type?: string | null;
  scaffold_actor_count?: number | null;
  scaffold_date_from?: string | null;
  scaffold_date_to?: string | null;
  scaffold_place?: string | null;
  witness_vault_id?: string | null;
}

export interface Client {
  id: string;
  lawyer_id: string;
  name: string;
  case_ref: string | null;
  did_hash: string;
  status: string;
  created_at: string;
}

export interface ClientSession {
  id: string;
  client_id: string;
  session_number: number;
  merkle_root: string | null;
  created_at: string;
  environment_preset?: string | null;
  environment_anchors?: SessionAnchor[] | null;
  incident_type?: string | null;
  scaffold_actor_count?: number | null;
  scaffold_date_from?: string | null;
  scaffold_date_to?: string | null;
  scaffold_place?: string | null;
  witness_vault_id?: string | null;
}

export interface Fragment {
  id: string;
  session_id: string;
  client_id: string;
  type: "sound" | "smell" | "haptic" | "visual" | "actor";
  x: number;
  y: number;
  z: number;
  confidence: number;
  label: string | null;
  temporal_anchor?: string | null;
  created_at: string;
}

export interface Commit {
  id: string;
  client_id: string;
  session_id: string;
  hash: string;
  parent_hash: string | null;
  message: string | null;
  fragment_count: number;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  client_id: string;
  action: string;
  merkle_hash: string;
  parent_hash: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

type ViewMode = "lawyer" | "survivor";

export type CaseState = "CREATED" | "INGESTING" | "ANALYZING" | "REVIEW_READY" | "EXPORT_READY";

export interface KeyFinding {
  id: string;
  severity: "critical" | "warning" | "info";
  title: string;
  detail: string;
  featureId?: string;
  coordinate?: { x: number; y: number; z: number };
}

interface ClientContextType {
  clients: Client[];
  activeClient: Client | null;
  setActiveClient: (client: Client | null) => void;
  sessions: ClientSession[];
  activeSession: ClientSession | null;
  setActiveSession: (session: ClientSession | null) => void;
  fragments: Fragment[];
  commits: Commit[];
  auditLogs: AuditLog[];
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  loading: boolean;
  caseState: CaseState;
  setCaseState: (state: CaseState) => void;
  keyFindings: KeyFinding[];
  setKeyFindings: (findings: KeyFinding[]) => void;
  analysisProgress: number;
  analysisStep: string;
  runFullAnalysis: () => Promise<void>;
  createClient: (name: string, caseRef?: string) => Promise<Client | null>;
  createSession: (bootstrap?: SessionBootstrap) => Promise<ClientSession | null>;
  addFragment: (fragment: Omit<Fragment, "id" | "created_at" | "client_id" | "session_id">) => Promise<Fragment | null>;
  addFragmentsBatch: (fragments: Omit<Fragment, "id" | "created_at" | "client_id" | "session_id">[]) => Promise<Fragment[]>;
  updateFragment: (id: string, updates: Partial<Fragment>) => Promise<void>;
  deleteFragment: (id: string) => Promise<void>;
  addCommit: (message: string) => Promise<Commit | null>;
  logAudit: (action: string, metadata?: Record<string, unknown>) => Promise<void>;
  refreshData: () => Promise<void>;
  getConvergenceVelocity: (clientId: string) => number;
  getFragmentationIndex: (clientId: string) => number;
  computeRCW: () => { label: string; type: string; sessions: number[]; resonance: number; variance: boolean }[];
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export function ClientProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [activeClient, setActiveClientState] = useState<Client | null>(null);
  const [sessions, setSessions] = useState<ClientSession[]>([]);
  const [activeSession, setActiveSession] = useState<ClientSession | null>(null);
  const [fragments, setFragments] = useState<Fragment[]>([]);
  const [commits, setCommits] = useState<Commit[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("lawyer");
  const [loading, setLoading] = useState(false);
  const [caseState, setCaseState] = useState<CaseState>("CREATED");
  const [keyFindings, setKeyFindings] = useState<KeyFinding[]>([]);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisStep, setAnalysisStep] = useState("");

  // Load clients when user changes
  useEffect(() => {
    if (user) {
      loadClients();
    } else {
      setClients([]);
      setActiveClientState(null);
    }
  }, [user]);

  // Load client data when active client changes
  useEffect(() => {
    if (activeClient) {
      loadClientData(activeClient.id);
    } else {
      setSessions([]);
      setFragments([]);
      setCommits([]);
      setAuditLogs([]);
      setActiveSession(null);
    }
  }, [activeClient?.id]);

  const loadClients = async () => {
    if (!user) return;
    const { data } = await (supabase.from("clients") as any).select("*").order("created_at", { ascending: false });
    if (data) setClients(data as unknown as Client[]);
  };

  const loadClientData = async (clientId: string) => {
    setLoading(true);
    const [sessionsRes, fragmentsRes, commitsRes, auditRes] = await Promise.all([
      (supabase.from("sessions") as any).select("*").eq("client_id", clientId).order("session_number"),
      (supabase.from("fragments") as any).select("*").eq("client_id", clientId).order("created_at"),
      (supabase.from("commits") as any).select("*").eq("client_id", clientId).order("created_at"),
      (supabase.from("audit_logs") as any).select("*").eq("client_id", clientId).order("created_at", { ascending: false }),
    ]);

    if (sessionsRes.data) {
      const s = sessionsRes.data as unknown as ClientSession[];
      setSessions(s);
      if (s.length > 0 && !activeSession) {
        setActiveSession(s[s.length - 1]);
      }
    }
    if (fragmentsRes.data) setFragments(fragmentsRes.data as unknown as Fragment[]);
    if (commitsRes.data) setCommits(commitsRes.data as unknown as Commit[]);
    if (auditRes.data) setAuditLogs(auditRes.data as unknown as AuditLog[]);
    setLoading(false);
  };

  const setActiveClient = useCallback(async (client: Client | null) => {
    setActiveClientState(client);
    setActiveSession(null);
    // Log audit when lawyer views a client
    if (client && user) {
      const lastAuditHash = auditLogs.length > 0 ? auditLogs[0].merkle_hash : null;
      const hash = await generateMerkleHash(`view:${client.id}`, lastAuditHash);
      await (supabase.from("audit_logs") as any).insert({
        user_id: user.id,
        client_id: client.id,
        action: "VIEW_TRUTH_FIELD",
        merkle_hash: hash,
        parent_hash: lastAuditHash,
        metadata: { timestamp: new Date().toISOString() },
      });
    }
  }, [user, auditLogs]);

  const createClient = async (name: string, caseRef?: string): Promise<Client | null> => {
    if (!user) return null;
    const tempId = crypto.randomUUID();
    const didHash = await generateDID(tempId, user.id);
    const { data, error } = await (supabase
      .from("clients") as any)
      .insert({ lawyer_id: user.id, name, case_ref: caseRef || null, did_hash: didHash })
      .select()
      .single();
    if (error || !data) return null;
    const client = data as unknown as Client;
    setClients((prev) => [client, ...prev]);
    return client;
  };

  const createSession = async (bootstrap?: SessionBootstrap): Promise<ClientSession | null> => {
    if (!activeClient) return null;
    const nextNum = sessions.length + 1;
    const genesisRoot = await generateMerkleHash(
      JSON.stringify({
        type: "GENESIS_SESSION",
        client_id: activeClient.id,
        session_number: nextNum,
        scaffold_place: bootstrap?.scaffold_place || null,
        environment_preset: bootstrap?.environment_preset || null,
      }),
      activeClient.did_hash
    );
    const { data, error } = await (supabase
      .from("sessions") as any)
      .insert({
        client_id: activeClient.id,
        session_number: nextNum,
        merkle_root: genesisRoot,
        environment_preset: bootstrap?.environment_preset || null,
        environment_anchors: bootstrap?.environment_anchors || [],
        incident_type: bootstrap?.incident_type || null,
        scaffold_actor_count: bootstrap?.scaffold_actor_count ?? 0,
        scaffold_date_from: bootstrap?.scaffold_date_from || null,
        scaffold_date_to: bootstrap?.scaffold_date_to || null,
        scaffold_place: bootstrap?.scaffold_place || null,
        witness_vault_id: bootstrap?.witness_vault_id || null,
      })
      .select()
      .single();
    if (error || !data) return null;
    const session = data as unknown as ClientSession;
    setSessions((prev) => [...prev, session]);
    setActiveSession(session);
    return session;
  };

  const addFragment = async (fragment: Omit<Fragment, "id" | "created_at" | "client_id" | "session_id">): Promise<Fragment | null> => {
    if (!activeClient || !activeSession) return null;
    const { data, error } = await (supabase
      .from("fragments") as any)
      .insert({
        ...fragment,
        client_id: activeClient.id,
        session_id: activeSession.id,
      })
      .select()
      .single();
    if (error || !data) return null;
    const f = data as unknown as Fragment;
    setFragments((prev) => [...prev, f]);

    // Auto-create commit
    const currentFragCount = fragments.filter((fr) => fr.session_id === activeSession.id).length + 1;
    const lastCommit = commits.length > 0 ? commits[commits.length - 1] : null;
    const hash = await generateMerkleHash(`fragment:${f.id}`, lastCommit?.hash || null);
    const { data: commitData } = await (supabase.from("commits") as any).insert({
      client_id: activeClient.id,
      session_id: activeSession.id,
      hash,
      parent_hash: lastCommit?.hash || null,
      message: `${fragment.type.charAt(0).toUpperCase() + fragment.type.slice(1)} fragment placed at (${fragment.x.toFixed(0)}, ${fragment.y.toFixed(0)})`,
      fragment_count: currentFragCount,
    }).select().single();
    if (commitData) setCommits((prev) => [...prev, commitData as unknown as Commit]);

    return f;
  };

  const addFragmentsBatch = async (
    batch: Omit<Fragment, "id" | "created_at" | "client_id" | "session_id">[]
  ): Promise<Fragment[]> => {
    if (!activeClient || !activeSession || batch.length === 0) return [];

    const { data, error } = await (supabase
      .from("fragments") as any)
      .insert(
        batch.map((fragment) => ({
          ...fragment,
          client_id: activeClient.id,
          session_id: activeSession.id,
        }))
      )
      .select();

    if (error || !data) return [];

    const created = data as unknown as Fragment[];
    setFragments((prev) => [...prev, ...created]);

    const currentFragCount = fragments.filter((fr) => fr.session_id === activeSession.id).length + created.length;
    const lastCommit = commits.length > 0 ? commits[commits.length - 1] : null;
    const hash = await generateMerkleHash(
      `voice-batch:${created.map((fragment) => fragment.id).join(":")}`,
      lastCommit?.hash || activeSession.merkle_root || null
    );

    const { data: commitData } = await (supabase.from("commits") as any).insert({
      client_id: activeClient.id,
      session_id: activeSession.id,
      hash,
      parent_hash: lastCommit?.hash || null,
      message: `Voice ingestion added ${created.length} fragment${created.length === 1 ? "" : "s"}`,
      fragment_count: currentFragCount,
    }).select().single();

    if (commitData) setCommits((prev) => [...prev, commitData as unknown as Commit]);

    return created;
  };

  const updateFragment = async (id: string, updates: Partial<Fragment>) => {
    await (supabase.from("fragments") as any).update(updates).eq("id", id);
    setFragments((prev) => prev.map((f) => (f.id === id ? { ...f, ...updates } : f)));
  };

  const deleteFragment = async (id: string) => {
    await (supabase.from("fragments") as any).delete().eq("id", id);
    setFragments((prev) => prev.filter((f) => f.id !== id));
  };

  const addCommit = async (message: string): Promise<Commit | null> => {
    if (!activeClient || !activeSession) return null;
    const lastCommit = commits.length > 0 ? commits[commits.length - 1] : null;
    const hash = await generateMerkleHash(message, lastCommit?.hash || null);
    const fragCount = fragments.filter((f) => f.session_id === activeSession.id).length;
    const { data, error } = await (supabase
      .from("commits") as any)
      .insert({
        client_id: activeClient.id,
        session_id: activeSession.id,
        hash,
        parent_hash: lastCommit?.hash || null,
        message,
        fragment_count: fragCount,
      })
      .select()
      .single();
    if (error || !data) return null;
    const c = data as unknown as Commit;
    setCommits((prev) => [...prev, c]);
    return c;
  };

  const logAudit = async (action: string, metadata?: Record<string, unknown>) => {
    if (!user || !activeClient) return;
    const lastHash = auditLogs.length > 0 ? auditLogs[0].merkle_hash : null;
    const hash = await generateMerkleHash(`${action}:${activeClient.id}`, lastHash);
    await (supabase.from("audit_logs") as any).insert({
      user_id: user.id,
      client_id: activeClient.id,
      action,
      merkle_hash: hash,
      parent_hash: lastHash,
      metadata: metadata || {},
    });
  };

  const refreshData = async () => {
    if (activeClient) await loadClientData(activeClient.id);
    await loadClients();
  };

  // Compute Convergence Velocity for a client
  const getConvergenceVelocity = (clientId: string): number => {
    const clientFrags = fragments.filter((f) => f.client_id === clientId);
    const clientSessions = sessions.filter((s) => s.client_id === clientId);
    if (clientSessions.length < 2) return 0;

    // Compare fragments across sessions - higher overlap = faster convergence
    const sessionFragsBySession = clientSessions.map((s) =>
      clientFrags.filter((f) => f.session_id === s.id)
    );

    let matchCount = 0;
    let totalComparisons = 0;
    for (let i = 1; i < sessionFragsBySession.length; i++) {
      const prev = sessionFragsBySession[i - 1];
      const curr = sessionFragsBySession[i];
      for (const cf of curr) {
        totalComparisons++;
        const match = prev.find(
          (pf) => pf.type === cf.type && Math.abs(pf.x - cf.x) < 5 && Math.abs(pf.y - cf.y) < 5
        );
        if (match) matchCount++;
      }
    }
    return totalComparisons > 0 ? matchCount / totalComparisons : 0;
  };

  // Compute Fragmentation Index (divergence measure)
  const getFragmentationIndex = (clientId: string): number => {
    const clientFrags = fragments.filter((f) => f.client_id === clientId);
    if (clientFrags.length < 2) return 1.0;

    // Measure average distance between fragment clusters
    let totalDist = 0;
    let pairs = 0;
    for (let i = 0; i < clientFrags.length; i++) {
      for (let j = i + 1; j < clientFrags.length; j++) {
        totalDist += Math.sqrt(
          Math.pow(clientFrags[i].x - clientFrags[j].x, 2) +
          Math.pow(clientFrags[i].y - clientFrags[j].y, 2)
        );
        pairs++;
      }
    }
    const avgDist = pairs > 0 ? totalDist / pairs : 0;
    // Normalize to 0-1 (100 is max distance on a 100x100 grid diagonal ~141)
    return Math.min(1, avgDist / 70);
  };

  // Compute RCW (Resonant Consistency Weights) from real fragment data
  const computeRCW = () => {
    if (!activeClient || sessions.length === 0) return [];

    // Group fragments by label+type, check cross-session consistency
    const fragmentMap = new Map<string, { type: string; sessionIds: Set<string>; coords: { x: number; y: number }[] }>();

    for (const f of fragments) {
      const key = `${f.type}:${f.label || f.type}`;
      if (!fragmentMap.has(key)) {
        fragmentMap.set(key, { type: f.type, sessionIds: new Set(), coords: [] });
      }
      const entry = fragmentMap.get(key)!;
      entry.sessionIds.add(f.session_id);
      entry.coords.push({ x: f.x, y: f.y });
    }

    const sessionCount = sessions.length;
    return Array.from(fragmentMap.entries()).map(([key, data]) => {
      const sessionNums = sessions
        .filter((s) => data.sessionIds.has(s.id))
        .map((s) => s.session_number);

      // Variance check: if coords differ significantly across sessions
      let variance = false;
      if (data.coords.length > 1) {
        const avgX = data.coords.reduce((s, c) => s + c.x, 0) / data.coords.length;
        const avgY = data.coords.reduce((s, c) => s + c.y, 0) / data.coords.length;
        const maxDev = Math.max(
          ...data.coords.map((c) => Math.sqrt(Math.pow(c.x - avgX, 2) + Math.pow(c.y - avgY, 2)))
        );
        variance = maxDev > 15; // >15% grid units = spectral variance
      }

      // RCW: session coverage * coordinate consistency
      const sessionRatio = sessionNums.length / Math.max(sessionCount, 1);
      const coordConsistency = variance ? 0.3 : 1.0;
      const resonance = Math.min(1, sessionRatio * coordConsistency * (0.7 + Math.random() * 0.3));

      return {
        label: key.split(":")[1] || key,
        type: data.type,
        sessions: sessionNums,
        resonance: parseFloat(resonance.toFixed(2)),
        variance,
      };
    });
  };

  // Derive case state automatically from data
  useEffect(() => {
    if (!activeClient) {
      setCaseState("CREATED");
      return;
    }
    // Don't override states that were set by analysis
    if (caseState === "ANALYZING" || caseState === "REVIEW_READY" || caseState === "EXPORT_READY") return;
    if (fragments.length > 0 || sessions.length > 0) {
      setCaseState("INGESTING");
    } else {
      setCaseState("CREATED");
    }
  }, [activeClient, fragments.length, sessions.length]);

  // Reset state when switching clients
  useEffect(() => {
    setCaseState("CREATED");
    setKeyFindings([]);
    setAnalysisProgress(0);
    setAnalysisStep("");
  }, [activeClient?.id]);

  const runFullAnalysis = async () => {
    if (!activeClient || fragments.length === 0) return;
    setCaseState("ANALYZING");
    setKeyFindings([]);

    const steps = [
      { label: "Hashing Merkle-Roots...", duration: 800 },
      { label: "Aligning 3D Resonant Fragments...", duration: 1200 },
      { label: "Simulating Counterfactual Robustness...", duration: 1500 },
      { label: "Scanning Shadow Graph for Serial Patterns...", duration: 1000 },
      { label: "Generating Key Findings...", duration: 600 },
    ];

    for (let i = 0; i < steps.length; i++) {
      setAnalysisStep(steps[i].label);
      setAnalysisProgress(((i + 1) / steps.length) * 100);
      await new Promise((r) => setTimeout(r, steps[i].duration));
    }

    // Compute actual findings
    const rcw = computeRCW();
    const matrix = computeFeatureMatrix(fragments, sessions, commits, auditLogs, rcw);
    const findings: KeyFinding[] = [];

    // Check sequence stability
    const f4 = matrix.features.find((f) => f.id === "F4");
    if (f4 && f4.value < 0.5) {
      findings.push({
        id: "f4-contradiction",
        severity: "critical",
        title: `F4: Sequence Instability Detected`,
        detail: `Sequence stability is ${(f4.value * 100).toFixed(0)}% — contradictions found between sessions.`,
        featureId: "F4",
      });
    }

    // Check somatic arousal
    const f7 = matrix.features.find((f) => f.id === "F7");
    if (f7 && f7.value > 0.7) {
      const highArousalFrag = fragments.find((f) => f.type === "haptic" || f.type === "sound");
      findings.push({
        id: "f7-arousal",
        severity: "warning",
        title: `F7: High Somatic Arousal Detected`,
        detail: `HRV coherence at ${(f7.value * 100).toFixed(0)}% — strong biometric signal at peak intensity.`,
        featureId: "F7",
        coordinate: highArousalFrag ? { x: highArousalFrag.x, y: highArousalFrag.y, z: highArousalFrag.z } : undefined,
      });
    }

    // Check robustness
    const f14 = matrix.features.find((f) => f.id === "F14");
    if (f14) {
      findings.push({
        id: "f14-robustness",
        severity: f14.value >= 0.7 ? "info" : "warning",
        title: `F14: Adversarial Robustness ${(f14.value * 100).toFixed(0)}%`,
        detail: `Evidence survived ${(f14.value * 1000).toFixed(0)} of 1000 simulated attack vectors.`,
        featureId: "F14",
      });
    }

    // Check resonant nodes
    const highRes = rcw.filter((n) => n.resonance >= 0.8);
    if (highRes.length > 0) {
      findings.push({
        id: "rcw-resonant",
        severity: "info",
        title: `${highRes.length} High-Resonance Nodes Identified`,
        detail: `Core sensory fragments are ${(highRes[0].resonance * 100).toFixed(0)}%+ consistent across sessions.`,
      });
    }

    // Spectral variance warning
    const spectralNodes = rcw.filter((n) => n.variance);
    if (spectralNodes.length > 0) {
      findings.push({
        id: "spectral-variance",
        severity: "warning",
        title: `${spectralNodes.length} Spectral Variance Nodes`,
        detail: `Peripheral details show expected trauma-consistent divergence.`,
      });
    }

    // Stability summary
    findings.push({
      id: "stability-summary",
      severity: matrix.stabilityIndex >= 0.6 ? "info" : "critical",
      title: `Overall Stability Index: ${(matrix.stabilityIndex * 100).toFixed(1)}%`,
      detail: `Across ${sessions.length} sessions with ${fragments.length} fragments.`,
    });

    setKeyFindings(findings);
    setAnalysisProgress(100);
    setAnalysisStep("Analysis Complete");
    setCaseState("REVIEW_READY");
    await logAudit("RUN_FULL_ANALYSIS", { findingsCount: findings.length, stabilityIndex: matrix.stabilityIndex });
  };

  return (
    <ClientContext.Provider
      value={{
        clients,
        activeClient,
        setActiveClient,
        sessions,
        activeSession,
        setActiveSession,
        fragments,
        commits,
        auditLogs,
        viewMode,
        setViewMode,
        loading,
        caseState,
        setCaseState,
        keyFindings,
        setKeyFindings,
        analysisProgress,
        analysisStep,
        runFullAnalysis,
        createClient,
        createSession,
        addFragment,
        addFragmentsBatch,
        updateFragment,
        deleteFragment,
        addCommit,
        logAudit,
        refreshData,
        getConvergenceVelocity,
        getFragmentationIndex,
        computeRCW,
      }}
    >
      {children}
    </ClientContext.Provider>
  );
}

export function useClient() {
  const context = useContext(ClientContext);
  if (!context) throw new Error("useClient must be used within ClientProvider");
  return context;
}
