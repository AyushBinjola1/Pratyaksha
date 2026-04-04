import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Plus, TrendingUp, Layers, Clock, ChevronRight, Search, Shield, Activity, AlertTriangle, FolderOpen, UserPlus, FileText, Fingerprint } from "lucide-react";
import { useClient } from "@/contexts/ClientContext";
import { useNavigate } from "react-router-dom";
import { shortHash } from "@/lib/crypto";
import { computeFeatureMatrix } from "@/lib/featureMatrix";

function ClientCard({ client, i, onSelect, sessions, fragments, commits, auditLogs, getConvergenceVelocity, getFragmentationIndex, computeRCW }: any) {
  const sesCount = sessions.filter((s: any) => s.client_id === client.id).length;
  const fragCount = fragments.filter((f: any) => f.client_id === client.id).length;
  const lastAnchor = (() => {
    const clientCommits = commits.filter((c: any) => c.client_id === client.id);
    return clientCommits.length > 0 ? clientCommits[clientCommits.length - 1].created_at : null;
  })();
  const convergence = getConvergenceVelocity(client.id);
  const fragIndex = getFragmentationIndex(client.id);

  const cFrags = fragments.filter((f: any) => f.client_id === client.id);
  const cSessions = sessions.filter((s: any) => s.client_id === client.id);
  const cCommits = commits.filter((c: any) => c.client_id === client.id);
  const cAudit = auditLogs.filter((a: any) => a.client_id === client.id);
  const rcwNodes = computeRCW();
  const matrix = cFrags.length > 0 ? computeFeatureMatrix(cFrags, cSessions, cCommits, cAudit, rcwNodes) : null;

  const alert = (() => {
    if (!matrix) return null;
    const f4 = matrix.features.find((f: any) => f.id === "F4");
    const f8 = matrix.features.find((f: any) => f.id === "F8");
    if (f4 && f4.value < 0.4) return { type: "warning" as const, message: "Low sequence stability — temporal ordering inconsistent." };
    if (f8 && f8.value < 0.3) return { type: "alert" as const, message: "High cognitive load detected during actor identification." };
    return null;
  })();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.05 }}
      onClick={() => onSelect(client)}
      className={`rounded-lg border bg-card p-4 cursor-pointer hover:border-primary/30 hover:glow-teal transition-all group ${
        alert?.type === "warning" ? "border-evidence-warning/40" : alert?.type === "alert" ? "border-evidence-fragile/40" : "border-border"
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <FolderOpen className="h-5 w-5 text-primary" />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">{client.name}</h3>
              <span className={`rounded-full px-2 py-0.5 font-mono text-[9px] ${
                client.status === "active" ? "bg-evidence-success/20 text-evidence-success" : "bg-secondary text-muted-foreground"
              }`}>
                {client.status?.toUpperCase()}
              </span>
            </div>
            {client.case_ref && (
              <span className="font-mono text-[10px] text-muted-foreground">REF: {client.case_ref}</span>
            )}
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
      </div>

      {alert && (
        <div className={`flex items-center gap-2 rounded px-3 py-1.5 mb-3 text-[11px] font-mono ${
          alert.type === "warning" ? "bg-evidence-warning/10 text-evidence-warning" : "bg-evidence-fragile/10 text-evidence-fragile"
        }`}>
          <AlertTriangle className="h-3 w-3 shrink-0" />
          {alert.message}
        </div>
      )}

      {/* Case folder contents summary */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="flex items-center gap-2 rounded border border-border bg-secondary/10 px-2 py-1.5">
          <Users className="h-3 w-3 text-primary" />
          <div>
            <div className="font-mono text-[9px] text-muted-foreground">PRIMARY SUBJECT</div>
            <div className="text-[10px] font-medium">1 vault</div>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded border border-border bg-secondary/10 px-2 py-1.5">
          <FileText className="h-3 w-3 text-muted-foreground" />
          <div>
            <div className="font-mono text-[9px] text-muted-foreground">DOCUMENTS</div>
            <div className="text-[10px] font-medium">0 files</div>
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-5 gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-1 font-mono text-[9px] text-muted-foreground">
            <TrendingUp className="h-3 w-3" />
            CONV.
          </div>
          <div className={`text-sm font-bold font-mono ${convergence >= 0.6 ? "text-primary" : convergence >= 0.3 ? "text-evidence-warning" : "text-muted-foreground"}`}>
            {convergence.toFixed(2)}
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-1 font-mono text-[9px] text-muted-foreground">
            <Layers className="h-3 w-3" />
            FRAG.
          </div>
          <div className={`text-sm font-bold font-mono ${fragIndex < 0.4 ? "text-primary" : fragIndex < 0.7 ? "text-evidence-warning" : "text-evidence-fragile"}`}>
            {fragIndex.toFixed(2)}
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-1 font-mono text-[9px] text-muted-foreground">
            <Shield className="h-3 w-3" />
            SESS.
          </div>
          <div className="text-sm font-bold font-mono">{sesCount}</div>
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-1 font-mono text-[9px] text-muted-foreground">
            <Clock className="h-3 w-3" />
            ANCHOR
          </div>
          <div className="text-[11px] font-mono text-muted-foreground">
            {lastAnchor ? new Date(lastAnchor).toLocaleDateString() : "—"}
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-1 font-mono text-[9px] text-muted-foreground">
            <Activity className="h-3 w-3" />
            STABILITY
          </div>
          {matrix ? (
            <div className="flex items-center gap-2">
              <div className={`text-sm font-bold font-mono ${
                matrix.stabilityIndex >= 0.7 ? "text-primary" : matrix.stabilityIndex >= 0.4 ? "text-evidence-warning" : "text-evidence-fragile"
              }`}>
                {matrix.stabilityIndex.toFixed(2)}
              </div>
              <div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    matrix.stabilityIndex >= 0.7 ? "bg-primary" : matrix.stabilityIndex >= 0.4 ? "bg-evidence-warning" : "bg-evidence-fragile"
                  }`}
                  style={{ width: `${matrix.stabilityIndex * 100}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="text-[11px] font-mono text-muted-foreground">—</div>
          )}
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2 font-mono text-[9px] text-muted-foreground">
        <span>DID: {shortHash(client.did_hash)}</span>
        <span>•</span>
        <span>{fragCount} fragments</span>
      </div>
    </motion.div>
  );
}

export default function ChamberOverviewPage() {
  const { clients, setActiveClient, createClient, sessions, fragments, commits, auditLogs, getConvergenceVelocity, getFragmentationIndex, computeRCW } = useClient();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCaseRef, setNewCaseRef] = useState("");
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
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

  const filtered = clients.filter(
    (c) => c.name.toLowerCase().includes(search.toLowerCase()) || c.case_ref?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="h-full p-4 space-y-4 overflow-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Case Folder Overview
          </h1>
          <p className="text-sm text-muted-foreground">
            {clients.length} active case{clients.length !== 1 ? "s" : ""} — Incident Folders with Subject & Witness Vaults
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate("/shadow-graph")}
            className="flex items-center gap-1.5 rounded border border-border bg-card px-3 py-2 text-sm text-muted-foreground hover:border-primary/30 hover:text-primary transition-colors"
          >
            <Fingerprint className="h-3.5 w-3.5" />
            Shadow Graph
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            New Case Folder
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search cases..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-border bg-card py-2.5 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
      </div>

      {/* Create dialog */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-lg border border-primary/30 bg-card p-4 space-y-3 glow-teal overflow-hidden"
          >
            <h3 className="font-mono text-xs tracking-wider text-muted-foreground">CREATE NEW CASE FOLDER</h3>
            <input
              type="text"
              placeholder="Case / Client Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded border border-border bg-secondary/30 px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
              autoFocus
            />
            <input
              type="text"
              placeholder="Case Reference (optional)"
              value={newCaseRef}
              onChange={(e) => setNewCaseRef(e.target.value)}
              className="w-full rounded border border-border bg-secondary/30 px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setShowCreate(false)}
                className="flex-1 rounded border border-border py-2 text-sm text-muted-foreground hover:bg-secondary/50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={creating || !newName.trim()}
                className="flex-1 rounded bg-primary py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create Case"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Client list as case folders */}
      <div className="space-y-3">
        {filtered.map((client, i) => (
          <ClientCard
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

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Users className="h-12 w-12 mb-3 opacity-30" />
            <p className="text-sm">{clients.length === 0 ? "No case folders created yet" : "No matching cases"}</p>
            <p className="text-xs mt-1">Create a new Case Folder to begin forensic ingestion</p>
          </div>
        )}
      </div>
    </div>
  );
}
