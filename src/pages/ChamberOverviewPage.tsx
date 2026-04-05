import { useState, useMemo, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, TrendingUp, Layers, Clock, Search, Shield,
  Activity, AlertTriangle, FolderOpen, FileText,
  Fingerprint, ChevronRight, BarChart2, Filter,
  SortAsc, RefreshCw,
} from "lucide-react";
import { useClient } from "@/contexts/ClientContext";
import { useNavigate } from "react-router-dom";
import { shortHash } from "@/lib/crypto";
import { computeFeatureMatrix } from "@/lib/featureMatrix";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Sphere, MeshDistortMaterial } from "@react-three/drei";
import { StabilityGauge } from "@/components/StabilityGauge";
import { GlassCard } from "@/components/GlassCard";

// ── Mini 3D thumbnail scene ───────────────────────────────────────────────────

function MiniSceneNode({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <mesh position={position}>
      <sphereGeometry args={[0.15, 12, 12]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} metalness={0.8} roughness={0.2} />
    </mesh>
  );
}

function Mini3DScene({ fragmentCount }: { fragmentCount: number }) {
  const nodes = useMemo(() => {
    const n = Math.min(fragmentCount, 8);
    return Array.from({ length: n }, (_, i) => ({
      position: [
        (Math.sin((i / n) * Math.PI * 2) * 0.7),
        (Math.cos((i / n) * 1.5) * 0.4),
        (Math.cos((i / n) * Math.PI * 2) * 0.7),
      ] as [number, number, number],
      color: i < n * 0.6 ? "#00E5C0" : i < n * 0.85 ? "#FFB03B" : "#FF5C5C",
    }));
  }, [fragmentCount]);

  return (
    <Canvas
      camera={{ position: [0, 1.2, 2.5], fov: 40 }}
      gl={{ antialias: true, alpha: true }}
      style={{ background: "transparent", borderRadius: 8 }}
    >
      <ambientLight intensity={0.3} />
      <pointLight position={[2, 2, 2]} intensity={1} color="#00E5C0" />
      <pointLight position={[-2, -1, -1]} intensity={0.5} color="#7AA2FF" />
      {nodes.map((node, i) => (
        <MiniSceneNode key={i} position={node.position} color={node.color} />
      ))}
      {/* Wireframe room outline */}
      <mesh>
        <boxGeometry args={[2.2, 1.4, 2.2]} />
        <meshBasicMaterial color="#1E2733" wireframe transparent opacity={0.4} />
      </mesh>
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={1.2}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 2.2}
      />
    </Canvas>
  );
}

// ── Individual case card ──────────────────────────────────────────────────────

function CaseCard({ client, i, onSelect, sessions, fragments, commits, auditLogs, getConvergenceVelocity, getFragmentationIndex, computeRCW }: any) {
  const sesCount = sessions.filter((s: any) => s.client_id === client.id).length;
  const fragCount = fragments.filter((f: any) => f.client_id === client.id).length;
  const navigate = useNavigate();

  const lastCommit = (() => {
    const c = commits.filter((c: any) => c.client_id === client.id);
    return c.length > 0 ? c[c.length - 1] : null;
  })();

  const convergence = getConvergenceVelocity(client.id);
  const fragIndex = getFragmentationIndex(client.id);

  const cFrags = fragments.filter((f: any) => f.client_id === client.id);
  const cSessions = sessions.filter((s: any) => s.client_id === client.id);
  const cCommits = commits.filter((c: any) => c.client_id === client.id);
  const cAudit = auditLogs.filter((a: any) => a.client_id === client.id);
  const rcwNodes = computeRCW();
  const matrix = cFrags.length > 0 ? computeFeatureMatrix(cFrags, cSessions, cCommits, cAudit, rcwNodes) : null;
  const stabilityPct = matrix ? Math.round(matrix.stabilityIndex * 100) : 0;
  const stabColor: "teal" | "amber" | "red" = stabilityPct >= 70 ? "teal" : stabilityPct >= 40 ? "amber" : "red";

  const hasAlert = (() => {
    if (!matrix) return false;
    const f4 = matrix.features.find((f: any) => f.id === "F4");
    const f8 = matrix.features.find((f: any) => f.id === "F8");
    return (f4 && f4.value < 0.4) || (f8 && f8.value < 0.3);
  })();

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.06, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    >
      <GlassCard
        glowing
        className="flex flex-col overflow-hidden group cursor-pointer"
        onClick={() => onSelect(client)}
      >
        {/* Alert banner */}
        {hasAlert && (
          <div
            className="flex items-center gap-2 px-4 py-2 text-[11px] font-mono"
            style={{ background: "rgba(255,92,92,0.08)", borderBottom: "1px solid rgba(255,92,92,0.2)" }}
          >
            <AlertTriangle className="h-3 w-3 shrink-0" style={{ color: "#FF5C5C" }} />
            <span style={{ color: "#FF5C5C" }}>Epistemic anomaly detected — review required</span>
          </div>
        )}

        {/* Card header */}
        <div className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3 mb-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: "rgba(0,229,192,0.08)", border: "1px solid rgba(0,229,192,0.2)" }}
              >
                <FolderOpen className="h-4 w-4" style={{ color: "#00E5C0" }} />
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-[15px] text-p-text leading-tight truncate"
                  style={{ letterSpacing: "-0.02em" }}>
                  {client.name}
                </h3>
                {client.case_ref && (
                  <div className="font-mono text-[10px] text-muted-foreground mt-0.5">
                    REF: {client.case_ref}
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span
                className="font-mono text-[9px] rounded px-2 py-0.5"
                style={{
                  background: client.status === "active" ? "rgba(0,229,192,0.12)" : "rgba(255,255,255,0.05)",
                  color: client.status === "active" ? "#00E5C0" : "rgba(139,152,165,0.7)",
                  border: `1px solid ${client.status === "active" ? "rgba(0,229,192,0.25)" : "rgba(255,255,255,0.08)"}`,
                }}
              >
                {(client.status ?? "inactive").toUpperCase()}
              </span>
            </div>
          </div>

          {/* DID hash */}
          <div className="font-mono text-[9px] text-muted-foreground">
            DID: 0x{shortHash(client.did_hash)}
          </div>
        </div>

        {/* Mini 3D thumbnail */}
        <div
          className="mx-4 rounded-lg overflow-hidden"
          style={{
            height: 120,
            background: "rgba(11,15,20,0.6)",
            border: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          <Suspense fallback={
            <div className="h-full flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-p-accent animate-pulse" />
            </div>
          }>
            <Mini3DScene fragmentCount={fragCount} />
          </Suspense>
        </div>

        {/* Metrics row */}
        <div
          className="grid grid-cols-4 gap-3 px-4 py-3 mt-2"
          style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}
        >
          {/* Vaults */}
          <div className="flex flex-col gap-1">
            <span className="label-overhead" style={{ fontSize: 9 }}>VAULTS</span>
            <span className="font-mono font-bold text-base" style={{ color: "#E6EDF3" }}>1</span>
          </div>

          {/* Fragments */}
          <div className="flex flex-col gap-1">
            <span className="label-overhead" style={{ fontSize: 9 }}>FRAGMENTS</span>
            <span className="font-mono font-bold text-base" style={{ color: fragCount > 0 ? "#00E5C0" : "rgba(139,152,165,0.7)" }}>
              {fragCount}
            </span>
            {fragCount > 0 && (
              <div className="stability-bar-track h-1">
                <div
                  className="stability-bar-fill"
                  style={{
                    width: `${Math.min(100, fragCount * 4)}%`,
                    background: "#00E5C0",
                  }}
                />
              </div>
            )}
          </div>

          {/* Stability gauge */}
          <div className="flex flex-col gap-1">
            <span className="label-overhead" style={{ fontSize: 9 }}>STABILITY</span>
            {matrix ? (
              <StabilityGauge value={stabilityPct} size={44} strokeWidth={3.5} label="" showValue />
            ) : (
              <span className="font-mono text-base text-muted-foreground">—</span>
            )}
          </div>

          {/* Last hash */}
          <div className="flex flex-col gap-1 min-w-0">
            <span className="label-overhead" style={{ fontSize: 9 }}>LAST HASH</span>
            <span className="font-mono text-[11px]" style={{ color: "#7AA2FF" }}>
              {lastCommit ? `0x${shortHash(lastCommit.hash)}` : "—"}
            </span>
          </div>
        </div>

        {/* Action row */}
        <div
          className="flex items-center gap-2 px-4 py-3"
          style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => onSelect(client)}
            className="btn-secondary text-[12px] py-1.5 flex-1"
          >
            Open Chamber
          </button>
          <button
            onClick={() => { onSelect(client); navigate("/shadow-graph"); }}
            className="btn-ghost text-[12px] py-1.5"
          >
            Shadow Graph
          </button>
          <button
            onClick={() => { onSelect(client); navigate("/export"); }}
            className="btn-ghost text-[12px] py-1.5"
          >
            Export Cert
          </button>
        </div>
      </GlassCard>
    </motion.div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function ChamberOverviewPage() {
  const { clients, setActiveClient, createClient, sessions, fragments, commits, auditLogs, getConvergenceVelocity, getFragmentationIndex, computeRCW } = useClient();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCaseRef, setNewCaseRef] = useState("");
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const navigate = useNavigate();

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    const client = await createClient(newName.trim(), newCaseRef.trim() || undefined);
    if (client) {
      setShowCreate(false);
      setNewName("");
      setNewCaseRef("");
    }
    setCreating(false);
  };

  const handleSelect = (client: typeof clients[0]) => {
    setActiveClient(client);
    navigate("/case-folder");
  };

  const filtered = clients.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch = c.name.toLowerCase().includes(q) || c.case_ref?.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div
      className="h-full overflow-auto scrollbar-thin bg-vignette bg-grid-pattern"
      style={{ background: "var(--bg-primary)" }}
    >
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* ── Header ── */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1
              className="font-display font-bold text-3xl"
              style={{ color: "#E6EDF3", letterSpacing: "-0.02em" }}
            >
              Chamber Overview
            </h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              {clients.length} incident folder{clients.length !== 1 ? "s" : ""} · Resonant Evidence Ledger
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/shadow-graph")}
              className="btn-ghost"
            >
              <Fingerprint className="h-4 w-4" />
              Shadow Graph
            </button>
            <button onClick={() => setShowCreate(true)} className="btn-primary">
              <Plus className="h-4 w-4" />
              New Case Folder
            </button>
          </div>
        </div>

        {/* ── Stats summary row ── */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "TOTAL CASES", value: clients.length, icon: FolderOpen, color: "#00E5C0" },
            { label: "TOTAL FRAGMENTS", value: fragments.length, icon: Layers, color: "#7AA2FF" },
            { label: "ACTIVE SESSIONS", value: sessions.length, icon: Activity, color: "#FFB03B" },
            { label: "CHAIN COMMITS", value: commits.length, icon: Shield, color: "#00E5C0" },
          ].map(({ label, value, icon: Icon, color }) => (
            <GlassCard key={label} className="p-4">
              <div className="flex items-center gap-3">
                <div
                  className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: `${color}14`, border: `1px solid ${color}30` }}
                >
                  <Icon className="h-4 w-4" style={{ color }} />
                </div>
                <div>
                  <div className="label-overhead" style={{ fontSize: 9 }}>{label}</div>
                  <div
                    className="font-display font-bold text-2xl mt-0.5"
                    style={{ color: "#E6EDF3", letterSpacing: "-0.02em" }}
                  >
                    {value}
                  </div>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* ── Search + filters ── */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
            />
            <input
              type="text"
              placeholder="Search cases by name, reference, or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl py-2.5 pl-10 pr-4 text-sm"
              style={{
                background: "rgba(18,24,33,0.8)",
                border: "1px solid rgba(255,255,255,0.07)",
                color: "#E6EDF3",
                outline: "none",
              }}
              onFocus={(e) => {
                e.target.style.borderColor = "rgba(0,229,192,0.35)";
                e.target.style.boxShadow = "0 0 16px rgba(0,229,192,0.08)";
              }}
              onBlur={(e) => {
                e.target.style.borderColor = "rgba(255,255,255,0.07)";
                e.target.style.boxShadow = "none";
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-muted-foreground" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg px-3 py-2 text-xs"
              style={{
                background: "rgba(18,24,33,0.8)",
                border: "1px solid rgba(255,255,255,0.07)",
                color: "rgba(139,152,165,0.9)",
              }}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* ── Create panel ── */}
        <AnimatePresence>
          {showCreate && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <GlassCard className="p-5">
                <h3 className="label-overhead mb-4">CREATE NEW CASE FOLDER</h3>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <input
                    type="text"
                    placeholder="Case / Subject Name *"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="rounded-lg px-3 py-2.5 text-sm"
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: "#E6EDF3",
                      outline: "none",
                    }}
                    onFocus={(e) => { e.target.style.borderColor = "rgba(0,229,192,0.4)"; }}
                    onBlur={(e) => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
                    autoFocus
                  />
                  <input
                    type="text"
                    placeholder="Case Reference (e.g. CB-ITM-2023-001)"
                    value={newCaseRef}
                    onChange={(e) => setNewCaseRef(e.target.value)}
                    className="rounded-lg px-3 py-2.5 text-sm"
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: "#E6EDF3",
                      outline: "none",
                    }}
                    onFocus={(e) => { e.target.style.borderColor = "rgba(0,229,192,0.4)"; }}
                    onBlur={(e) => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowCreate(false)}
                    className="btn-ghost flex-none px-6"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreate}
                    disabled={creating || !newName.trim()}
                    className="btn-primary"
                    style={{ opacity: creating || !newName.trim() ? 0.5 : 1 }}
                  >
                    {creating ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        Create Case Folder
                      </>
                    )}
                  </button>
                </div>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Case card grid ── */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((client, i) => (
              <CaseCard
                key={client.id}
                client={client}
                i={i}
                onSelect={handleSelect}
                sessions={sessions}
                fragments={fragments}
                commits={commits}
                auditLogs={auditLogs}
                getConvergenceVelocity={getConvergenceVelocity}
                getFragmentationIndex={getFragmentationIndex}
                computeRCW={computeRCW}
              />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-24"
          >
            <div
              className="h-20 w-20 rounded-2xl flex items-center justify-center mb-5"
              style={{ background: "rgba(0,229,192,0.06)", border: "1px solid rgba(0,229,192,0.12)" }}
            >
              <FolderOpen className="h-9 w-9" style={{ color: "rgba(0,229,192,0.5)" }} />
            </div>
            <h3 className="font-display font-bold text-lg mb-2" style={{ color: "#E6EDF3" }}>
              {clients.length === 0 ? "No case folders yet" : "No matches found"}
            </h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm mb-6">
              {clients.length === 0
                ? "Create your first forensic case folder to begin somatic ingestion and testimony capture."
                : "Try adjusting your search or filter criteria."}
            </p>
            {clients.length === 0 && (
              <button onClick={() => setShowCreate(true)} className="btn-primary">
                <Plus className="h-4 w-4" />
                Create First Case
              </button>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
