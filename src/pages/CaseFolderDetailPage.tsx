import { useState, useEffect, useMemo, Suspense, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Shield, Activity, Fingerprint, X, Layers,
  Plus, Trash2, Users, UserPlus, FileText, AlertTriangle,
  Box, RotateCcw, ZoomIn, ZoomOut, ChevronDown,
} from "lucide-react";
import { useClient } from "@/contexts/ClientContext";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { shortHash, generateDID } from "@/lib/crypto";
import { useAuth } from "@/contexts/AuthContext";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment } from "@react-three/drei";
import { FragmentNode, FragmentConfidence } from "@/components/FragmentNode3D";
import { TranscriptPanel, TranscriptEntry } from "@/components/TranscriptPanel";
import { GlassCard } from "@/components/GlassCard";
import { StabilityGauge } from "@/components/StabilityGauge";
import * as THREE from "three";

// ── Interfaces ────────────────────────────────────────────────────────────────

interface WitnessVault {
  id: string;
  client_id: string;
  witness_name: string;
  witness_type: string;
  did_hash: string;
  created_at: string;
}

interface CaseDocument {
  id: string;
  client_id: string;
  name: string;
  doc_type: string;
  hash: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

// ── Spatial 3D Scene ──────────────────────────────────────────────────────────

function RoomWireframe() {
  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]}>
        <planeGeometry args={[6, 6]} />
        <meshBasicMaterial color="#1E2733" wireframe transparent opacity={0.25} />
      </mesh>
      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 1.8, 0]}>
        <planeGeometry args={[6, 6]} />
        <meshBasicMaterial color="#1E2733" wireframe transparent opacity={0.1} />
      </mesh>
      {/* Back wall */}
      <mesh position={[0, 0.3, -3]}>
        <planeGeometry args={[6, 3]} />
        <meshBasicMaterial color="#1E2733" wireframe transparent opacity={0.15} />
      </mesh>
      {/* Left wall */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-3, 0.3, 0]}>
        <planeGeometry args={[6, 3]} />
        <meshBasicMaterial color="#1E2733" wireframe transparent opacity={0.1} />
      </mesh>
      {/* Right wall */}
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[3, 0.3, 0]}>
        <planeGeometry args={[6, 3]} />
        <meshBasicMaterial color="#1E2733" wireframe transparent opacity={0.1} />
      </mesh>
    </group>
  );
}

// ── Convert fragments to 3D nodes ─────────────────────────────────────────────

function fragmentTo3DNode(frag: any, index: number, total: number) {
  const angle = (index / Math.max(1, total)) * Math.PI * 2;
  const radius = 1.2 + (index % 3) * 0.4;
  const x = Math.sin(angle) * radius;
  const z = Math.cos(angle) * radius;
  const y = -0.5 + (index % 4) * 0.4;

  const conf: FragmentConfidence =
    (frag.confidence ?? 0.5) > 0.65
      ? "high"
      : (frag.confidence ?? 0.5) > 0.35
      ? "partial"
      : "contradiction";

  return { position: [x, y, z] as [number, number, number], confidence: conf, id: frag.id };
}

// ── Main chamber scene canvas ─────────────────────────────────────────────────

function ChamberCanvas({
  fragments,
  selectedFragmentId,
  onSelectFragment,
}: {
  fragments: any[];
  selectedFragmentId: string | null;
  onSelectFragment: (id: string) => void;
}) {
  const nodes = useMemo(
    () => fragments.slice(0, 24).map((f, i) => fragmentTo3DNode(f, i, fragments.length)),
    [fragments]
  );
  const orbitRef = useState<any>(null);

  return (
    <Canvas
      camera={{ position: [0, 2, 5], fov: 50 }}
      gl={{ antialias: true, alpha: false }}
      style={{ background: "transparent" }}
    >
      <color attach="background" args={["#0B0F14"]} />
      <fog attach="fog" args={["#0B0F14", 8, 18]} />

      <ambientLight intensity={0.2} />
      <pointLight position={[0, 3, 0]} intensity={1.5} color="#00E5C0" distance={8} decay={2} />
      <pointLight position={[-4, 1, -3]} intensity={0.6} color="#7AA2FF" distance={6} decay={2} />
      <pointLight position={[4, 0, 3]} intensity={0.4} color="#1E2733" distance={5} decay={2} />

      <RoomWireframe />

      {nodes.map((node, i) => (
        <FragmentNode
          key={node.id}
          position={node.position}
          confidence={node.confidence}
          floatOffset={i * 0.8}
          selected={selectedFragmentId === node.id}
          onClick={() => onSelectFragment(node.id)}
        />
      ))}

      {/* Empty state orbs */}
      {fragments.length === 0 && (
        <group>
          {[0, 1, 2].map((i) => (
            <FragmentNode
              key={`placeholder-${i}`}
              position={[Math.sin((i / 3) * Math.PI * 2) * 1.2, 0, Math.cos((i / 3) * Math.PI * 2) * 1.2]}
              confidence="partial"
              floatOffset={i * 1.2}
            />
          ))}
        </group>
      )}

      <OrbitControls
        enableZoom
        zoomSpeed={0.7}
        enablePan={false}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 2.2}
        minDistance={2.5}
        maxDistance={10}
      />
    </Canvas>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

type ChamberTab = "chamber" | "vault" | "documents";

export default function CaseFolderDetailPage() {
  const { activeClient, sessions, fragments, commits, logAudit } = useClient();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [witnesses, setWitnesses] = useState<WitnessVault[]>([]);
  const [documents, setDocuments] = useState<CaseDocument[]>([]);
  const [showAddWitness, setShowAddWitness] = useState(false);
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [witnessName, setWitnessName] = useState("");
  const [witnessType, setWitnessType] = useState("witness");
  const [docName, setDocName] = useState("");
  const [docType, setDocType] = useState("general");
  const [creating, setCreating] = useState(false);
  const [activeTab, setActiveTab] = useState<ChamberTab>("chamber");
  const [selectedFragmentId, setSelectedFragmentId] = useState<string | null>(null);
  const [sealedIds, setSealedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (activeClient) {
      loadWitnesses();
      loadDocuments();
    }
  }, [activeClient?.id]);

  const loadWitnesses = async () => {
    if (!activeClient) return;
    const { data } = await (supabase.from("witness_vaults") as any)
      .select("*").eq("client_id", activeClient.id).order("created_at");
    if (data) setWitnesses(data as WitnessVault[]);
  };

  const loadDocuments = async () => {
    if (!activeClient) return;
    const { data } = await (supabase.from("case_documents") as any)
      .select("*").eq("client_id", activeClient.id).order("created_at");
    if (data) setDocuments(data as CaseDocument[]);
  };

  const handleAddWitness = async () => {
    if (!activeClient || !witnessName.trim()) return;
    setCreating(true);
    const didHash = await generateDID(crypto.randomUUID(), activeClient.id);
    const { error } = await (supabase.from("witness_vaults") as any).insert({
      client_id: activeClient.id,
      witness_name: witnessName.trim(),
      witness_type: witnessType,
      did_hash: didHash,
    });
    if (!error) {
      await logAudit("WITNESS_ADDED", { witness_name: witnessName.trim(), witness_type: witnessType });
      setWitnessName("");
      setShowAddWitness(false);
      loadWitnesses();
    }
    setCreating(false);
  };

  const handleDeleteWitness = async (id: string) => {
    await (supabase.from("witness_vaults") as any).delete().eq("id", id);
    await logAudit("WITNESS_REMOVED", { witness_id: id });
    loadWitnesses();
  };

  const handleAddDocument = async () => {
    if (!activeClient || !docName.trim()) return;
    setCreating(true);
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(docName + Date.now())))
    ).map((b) => b.toString(16).padStart(2, "0")).join("");
    const { error } = await (supabase.from("case_documents") as any).insert({
      client_id: activeClient.id,
      name: docName.trim(),
      doc_type: docType,
      hash,
    });
    if (!error) {
      await logAudit("DOCUMENT_ADDED", { doc_name: docName.trim(), doc_type: docType });
      setDocName("");
      setShowAddDoc(false);
      loadDocuments();
    }
    setCreating(false);
  };

  // Build transcript entries from fragments
  const transcriptEntries = useMemo<TranscriptEntry[]>(() => {
    return fragments.slice(0, 40).map((f, i) => ({
      id: f.id,
      timestamp: `00:${String(Math.floor(i * 0.7 * 60)).padStart(2, "0")}`,
      text: f.label
        ? `[${f.type.toUpperCase()}] ${f.label}`
        : `${f.type.charAt(0).toUpperCase() + f.type.slice(1)} fragment at (${f.x.toFixed(1)}, ${f.y.toFixed(1)}, ${f.z.toFixed(1)})`,
      anchorLabel: f.temporal_anchor ?? undefined,
      sealed: sealedIds.has(f.id),
      confidence: f.confidence > 0.65 ? "high" : f.confidence > 0.35 ? "partial" : "contradiction",
    }));
  }, [fragments, sealedIds]);

  const consensusScore = useMemo(() => {
    if (sessions.length < 2) return null;
    const bySession = sessions.map((s) => fragments.filter((f) => f.session_id === s.id));
    let overlap = 0, total = 0;
    for (let i = 0; i < bySession.length; i++) {
      for (let j = i + 1; j < bySession.length; j++) {
        for (const a of bySession[i]) {
          total++;
          const match = bySession[j].find(
            (b) => b.type === a.type && Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2)) < 15
          );
          if (match) overlap++;
        }
      }
    }
    return total > 0 ? { score: overlap / total * 100 } : null;
  }, [fragments, sessions]);

  if (!activeClient) {
    return (
      <div className="flex h-full items-center justify-center flex-col gap-4">
        <div
          className="h-16 w-16 rounded-2xl flex items-center justify-center"
          style={{ background: "rgba(0,229,192,0.06)", border: "1px solid rgba(0,229,192,0.15)" }}
        >
          <Box className="h-7 w-7" style={{ color: "rgba(0,229,192,0.5)" }} />
        </div>
        <p className="text-sm text-muted-foreground">Select a case from Chamber Overview</p>
        <button onClick={() => navigate("/chamber")} className="btn-secondary">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Chamber
        </button>
      </div>
    );
  }

  const lastCommitHash = commits.length > 0 ? commits[commits.length - 1].hash : null;

  return (
    <div
      className="flex flex-col h-full overflow-hidden"
      style={{ background: "var(--bg-primary)" }}
    >
      {/* ── Page header ── */}
      <div
        className="flex items-center gap-4 px-5 py-3 shrink-0"
        style={{ borderBottom: "1px solid var(--border-subtle)", background: "rgba(18,24,33,0.5)" }}
      >
        <button
          onClick={() => navigate("/chamber")}
          className="btn-ghost p-2"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="flex-1 min-w-0">
          <h1
            className="font-display font-bold text-xl leading-tight"
            style={{ color: "#E6EDF3", letterSpacing: "-0.02em" }}
          >
            {activeClient.name}
          </h1>
          <div className="flex items-center gap-3 font-mono text-[10px] text-muted-foreground mt-0.5">
            {activeClient.case_ref && <span>REF: {activeClient.case_ref}</span>}
            <span>DID: 0x{shortHash(activeClient.did_hash)}</span>
            <span>·</span>
            <span>{sessions.length} sessions</span>
            <span>·</span>
            <span>{fragments.length} fragments</span>
            {lastCommitHash && (
              <>
                <span>·</span>
                <span style={{ color: "#7AA2FF" }}>HASH: 0x{shortHash(lastCommitHash)}</span>
              </>
            )}
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-1 rounded-lg p-1" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
          {(["chamber", "vault", "documents"] as ChamberTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="px-3 py-1.5 rounded-md text-xs font-medium transition-all"
              style={{
                background: activeTab === tab ? "#00E5C0" : "transparent",
                color: activeTab === tab ? "#0B0F14" : "rgba(139,152,165,0.8)",
              }}
            >
              {tab === "chamber" ? "3D Chamber" : tab === "vault" ? "Witness Vaults" : "Documents"}
            </button>
          ))}
        </div>

        <button
          onClick={() => navigate("/ingestion")}
          className="btn-primary"
        >
          <Activity className="h-3.5 w-3.5" />
          Open Ingestion
        </button>
      </div>

      {/* ── Main content ── */}
      <div className="flex-1 overflow-hidden">
        {/* ── CHAMBER TAB: 70/30 split ── */}
        {activeTab === "chamber" && (
          <div className="flex h-full">
            {/* 3D Canvas — 70% */}
            <div className="flex-1 relative overflow-hidden">
              {/* Background grid */}
              <div
                className="absolute inset-0 bg-grid-pattern opacity-50"
                style={{ backgroundSize: "40px 40px" }}
              />

              <div className="absolute inset-0">
                <Suspense fallback={
                  <div className="h-full flex items-center justify-center gap-3">
                    <div className="h-2 w-2 rounded-full bg-p-accent animate-pulse" />
                    <span className="font-mono text-xs text-muted-foreground">Loading 3D Scene...</span>
                  </div>
                }>
                  <ChamberCanvas
                    fragments={fragments}
                    selectedFragmentId={selectedFragmentId}
                    onSelectFragment={setSelectedFragmentId}
                  />
                </Suspense>
              </div>

              {/* Overlay info */}
              <div className="absolute top-4 left-4 flex items-center gap-3">
                {fragments.length === 0 ? (
                  <div
                    className="flex items-center gap-2 rounded-lg px-3 py-2"
                    style={{ background: "rgba(0,0,0,0.6)", border: "1px solid rgba(255,255,255,0.07)" }}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 text-evidence-warning" />
                    <span className="font-mono text-[11px] text-muted-foreground">
                      No fragments — start ingestion to populate scene
                    </span>
                  </div>
                ) : (
                  <div
                    className="flex items-center gap-2 rounded-lg px-3 py-2"
                    style={{ background: "rgba(0,0,0,0.6)", border: "1px solid rgba(0,229,192,0.15)" }}
                  >
                    <div className="h-1.5 w-1.5 rounded-full bg-p-accent animate-pulse-teal" />
                    <span className="font-mono text-[11px]" style={{ color: "#00E5C0" }}>
                      {fragments.length} nodes · click to inspect
                    </span>
                  </div>
                )}
              </div>

              {/* Consensus score overlay */}
              {consensusScore && (
                <div className="absolute top-4 right-4">
                  <div
                    className="rounded-xl px-4 py-3"
                    style={{ background: "rgba(0,0,0,0.7)", border: "1px solid rgba(0,229,192,0.2)" }}
                  >
                    <div className="label-overhead mb-1">CROSS-SESSION CONSENSUS</div>
                    <div
                      className="font-display font-bold text-2xl"
                      style={{
                        color: consensusScore.score >= 70 ? "#00E5C0" : consensusScore.score >= 40 ? "#FFB03B" : "#FF5C5C",
                        letterSpacing: "-0.02em",
                      }}
                    >
                      {consensusScore.score.toFixed(0)}%
                    </div>
                    <div className="font-mono text-[9px] text-muted-foreground">CORROBORATION</div>
                  </div>
                </div>
              )}

              {/* Bottom controls overlay */}
              <div
                className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-xl px-4 py-2.5"
                style={{ background: "rgba(0,0,0,0.75)", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                  <Box className="h-3.5 w-3.5" />
                  <select
                    className="bg-transparent text-[10px] text-muted-foreground border-none outline-none"
                  >
                    <option>Room Preset</option>
                    <option>Vehicle Interior</option>
                    <option>Open Space</option>
                  </select>
                </div>
                <span style={{ color: "rgba(255,255,255,0.15)" }}>│</span>
                <span className="font-mono text-[10px] text-muted-foreground">Orbit + Scroll to zoom</span>
                <span style={{ color: "rgba(255,255,255,0.15)" }}>│</span>
                <span className="font-mono text-[10px] text-muted-foreground">Double-click node: inspect</span>
              </div>
            </div>

            {/* Transcript panel — 30% */}
            <div
              className="w-80 shrink-0 p-3 overflow-hidden"
              style={{ borderLeft: "1px solid var(--border-subtle)" }}
            >
              <TranscriptPanel
                entries={transcriptEntries}
                selectedId={selectedFragmentId ?? undefined}
                sessionDuration={sessions.length > 0 ? `${sessions.length} sess.` : undefined}
                onSelect={setSelectedFragmentId}
                onSeal={(id) => setSealedIds((prev) => new Set([...prev, id]))}
                onEdit={(id, text) => console.log("Edit fragment", id, text)}
                onDelete={(id) => console.log("Delete fragment", id)}
                onAnchor={(id, label) => console.log("Anchor", id, label)}
              />
            </div>
          </div>
        )}

        {/* ── VAULT TAB: Witness management ── */}
        {activeTab === "vault" && (
          <div className="h-full overflow-y-auto scrollbar-thin p-5">
            <div className="max-w-3xl mx-auto space-y-4">
              {/* Primary subject */}
              <GlassCard className="p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Shield className="h-4 w-4" style={{ color: "#00E5C0" }} />
                  <h3 className="label-overhead">PRIMARY SUBJECT VAULT</h3>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: "Sessions", value: sessions.length },
                    { label: "Fragments", value: fragments.length },
                    { label: "Sensory Types", value: `${new Set(fragments.map((f) => f.type)).size}/5` },
                  ].map(({ label, value }) => (
                    <div key={label} className="text-center">
                      <div className="font-display font-bold text-2xl" style={{ color: "#00E5C0", letterSpacing: "-0.02em" }}>
                        {value}
                      </div>
                      <div className="label-overhead mt-1">{label}</div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => navigate("/ingestion")}
                  className="btn-secondary mt-4 w-full justify-center"
                >
                  Open Somatic Grid
                </button>
              </GlassCard>

              {/* Witness vaults */}
              <GlassCard className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <h3 className="label-overhead">WITNESS SUB-VAULTS ({witnesses.length})</h3>
                  </div>
                  <button onClick={() => setShowAddWitness(true)} className="btn-secondary text-xs py-1 px-3">
                    <UserPlus className="h-3 w-3" />
                    Add
                  </button>
                </div>

                <AnimatePresence>
                  {showAddWitness && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-2 mb-4 overflow-hidden"
                    >
                      <input
                        type="text"
                        placeholder="Witness name"
                        value={witnessName}
                        onChange={(e) => setWitnessName(e.target.value)}
                        className="w-full rounded-lg px-3 py-2 text-sm"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#E6EDF3", outline: "none" }}
                        autoFocus
                      />
                      <select
                        value={witnessType}
                        onChange={(e) => setWitnessType(e.target.value)}
                        className="w-full rounded-lg px-3 py-2 text-sm"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#E6EDF3" }}
                      >
                        <option value="witness">Witness</option>
                        <option value="expert">Expert Witness</option>
                        <option value="bystander">Bystander</option>
                        <option value="first_responder">First Responder</option>
                      </select>
                      <div className="flex gap-2">
                        <button onClick={() => setShowAddWitness(false)} className="btn-ghost flex-1 justify-center">Cancel</button>
                        <button onClick={handleAddWitness} disabled={creating || !witnessName.trim()} className="btn-primary flex-1 justify-center">
                          {creating ? "Adding..." : "Add Witness"}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="space-y-2">
                  {witnesses.map((w) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between rounded-lg px-3 py-2.5"
                      style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.05)" }}
                    >
                      <div>
                        <div className="text-sm font-medium text-p-text">{w.witness_name}</div>
                        <div className="flex items-center gap-2 font-mono text-[9px] text-muted-foreground mt-0.5">
                          <span className="rounded px-1.5 py-0.5" style={{ background: "rgba(122,162,255,0.1)", color: "#7AA2FF" }}>
                            {w.witness_type}
                          </span>
                          <span>DID: 0x{shortHash(w.did_hash)}</span>
                        </div>
                      </div>
                      <button onClick={() => handleDeleteWitness(w.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {witnesses.length === 0 && !showAddWitness && (
                    <p className="text-xs text-muted-foreground text-center py-6">No witness vaults added</p>
                  )}
                </div>
              </GlassCard>
            </div>
          </div>
        )}

        {/* ── DOCUMENTS TAB ── */}
        {activeTab === "documents" && (
          <div className="h-full overflow-y-auto scrollbar-thin p-5">
            <div className="max-w-3xl mx-auto space-y-4">
              <GlassCard className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <h3 className="label-overhead">EVIDENCE ARTIFACTS ({documents.length})</h3>
                  </div>
                  <button onClick={() => setShowAddDoc(true)} className="btn-secondary text-xs py-1 px-3">
                    <Plus className="h-3 w-3" />
                    Add
                  </button>
                </div>

                <AnimatePresence>
                  {showAddDoc && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-2 mb-4 overflow-hidden"
                    >
                      <input
                        type="text"
                        placeholder="Document name"
                        value={docName}
                        onChange={(e) => setDocName(e.target.value)}
                        className="w-full rounded-lg px-3 py-2 text-sm"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#E6EDF3", outline: "none" }}
                        autoFocus
                      />
                      <select
                        value={docType}
                        onChange={(e) => setDocType(e.target.value)}
                        className="w-full rounded-lg px-3 py-2 text-sm"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#E6EDF3" }}
                      >
                        <option value="general">General</option>
                        <option value="medical">Medical Report</option>
                        <option value="forensic">Forensic Report</option>
                        <option value="legal">Legal Document</option>
                        <option value="identity">Identity Verification</option>
                        <option value="photo">Photographic Evidence</option>
                      </select>
                      <div className="flex gap-2">
                        <button onClick={() => setShowAddDoc(false)} className="btn-ghost flex-1 justify-center">Cancel</button>
                        <button onClick={handleAddDocument} disabled={creating || !docName.trim()} className="btn-primary flex-1 justify-center">
                          {creating ? "Adding..." : "Add Document"}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="space-y-2">
                  {documents.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between rounded-lg px-3 py-2.5"
                      style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.05)" }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="h-8 w-8 rounded-lg flex items-center justify-center"
                          style={{ background: "rgba(122,162,255,0.08)", border: "1px solid rgba(122,162,255,0.2)" }}
                        >
                          <FileText className="h-3.5 w-3.5" style={{ color: "#7AA2FF" }} />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-p-text">{d.name}</div>
                          <div className="flex items-center gap-2 font-mono text-[9px] text-muted-foreground mt-0.5">
                            <span className="rounded px-1.5 py-0.5" style={{ background: "rgba(122,162,255,0.08)", color: "#7AA2FF" }}>
                              {d.doc_type}
                            </span>
                            <span>SHA: 0x{shortHash(d.hash)}</span>
                          </div>
                        </div>
                      </div>
                      <Fingerprint className="h-3.5 w-3.5" style={{ color: "rgba(0,229,192,0.4)" }} />
                    </div>
                  ))}
                  {documents.length === 0 && !showAddDoc && (
                    <p className="text-xs text-muted-foreground text-center py-6">No evidence artifacts filed</p>
                  )}
                </div>
              </GlassCard>

              {/* Audit footer */}
              <div
                className="flex items-center gap-3 rounded-xl px-4 py-3"
                style={{ background: "rgba(0,229,192,0.04)", border: "1px solid rgba(0,229,192,0.12)" }}
              >
                <Shield className="h-4 w-4 shrink-0" style={{ color: "#00E5C0" }} />
                <p className="font-mono text-[10px] text-muted-foreground">
                  CASE FOLDER AUDIT: All additions, filings, and vault access events are cryptographically logged and immutable.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
