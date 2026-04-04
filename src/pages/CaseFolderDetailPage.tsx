import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Users, UserPlus, FileText, Plus, Trash2, Shield, Activity, ChevronRight, Fingerprint, X } from "lucide-react";
import { useClient } from "@/contexts/ClientContext";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { shortHash, generateDID } from "@/lib/crypto";
import { useAuth } from "@/contexts/AuthContext";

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

export default function CaseFolderDetailPage() {
  const { activeClient, sessions, fragments, logAudit } = useClient();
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
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(docName + Date.now()))))
      .map(b => b.toString(16).padStart(2, "0")).join("");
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

  // Consensus scoring: compare primary subject fragments across sessions
  const consensusScore = useMemo(() => {
    if (sessions.length < 2) return null;
    const bySession = sessions.map(s => fragments.filter(f => f.session_id === s.id));
    let overlap = 0, total = 0;
    for (let i = 0; i < bySession.length; i++) {
      for (let j = i + 1; j < bySession.length; j++) {
        for (const a of bySession[i]) {
          total++;
          const match = bySession[j].find(b =>
            b.type === a.type && Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2)) < 15
          );
          if (match) overlap++;
        }
      }
    }
    return total > 0 ? { score: overlap / total, overlap, total } : null;
  }, [fragments, sessions]);

  if (!activeClient) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <p className="text-sm">Select a case from Chamber Overview</p>
      </div>
    );
  }

  return (
    <div className="h-full p-4 space-y-4 overflow-auto">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/chamber")} className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-semibold">{activeClient.name}</h1>
          <div className="flex items-center gap-3 font-mono text-[10px] text-muted-foreground">
            <span>REF: {activeClient.case_ref || "—"}</span>
            <span>•</span>
            <span>DID: {shortHash(activeClient.did_hash)}</span>
            <span>•</span>
            <span>{sessions.length} sessions</span>
            <span>•</span>
            <span>{fragments.length} fragments</span>
          </div>
        </div>
        <button
          onClick={() => navigate("/ingestion")}
          className="flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Activity className="h-3.5 w-3.5" />
          Open Ingestion
        </button>
      </div>

      {/* Consensus Score */}
      {consensusScore && (
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-mono text-xs tracking-wider text-primary">CROSS-SESSION CONSENSUS (F19)</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Spatial overlap between sessions: {consensusScore.overlap}/{consensusScore.total} fragment pairs within 15-unit radius
              </p>
            </div>
            <div className="text-right">
              <div className={`text-2xl font-bold font-mono ${
                consensusScore.score >= 0.7 ? "text-primary" : consensusScore.score >= 0.4 ? "text-evidence-warning" : "text-evidence-fragile"
              }`}>
                {(consensusScore.score * 100).toFixed(0)}%
              </div>
              <span className="font-mono text-[9px] text-muted-foreground">CORROBORATION</span>
            </div>
          </div>
          <div className="mt-2 h-2 rounded-full bg-secondary overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                consensusScore.score >= 0.7 ? "bg-primary" : consensusScore.score >= 0.4 ? "bg-evidence-warning" : "bg-evidence-fragile"
              }`}
              style={{ width: `${consensusScore.score * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Primary Subject Vault */}
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Shield className="h-4 w-4 text-primary" />
            <h3 className="font-mono text-xs tracking-wider text-muted-foreground">PRIMARY SUBJECT VAULT</h3>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Sessions</span>
              <span className="font-mono">{sessions.length}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Fragments</span>
              <span className="font-mono">{fragments.length}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Sensory Types</span>
              <span className="font-mono">{new Set(fragments.map(f => f.type)).size}/5</span>
            </div>
            <button
              onClick={() => navigate("/ingestion")}
              className="w-full mt-2 flex items-center justify-center gap-1.5 rounded border border-primary/30 bg-primary/10 py-1.5 text-xs text-primary hover:bg-primary/20"
            >
              <ChevronRight className="h-3 w-3" /> Open Somatic Grid
            </button>
          </div>
        </div>

        {/* Witness Vaults */}
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-mono text-xs tracking-wider text-muted-foreground">WITNESS SUB-VAULTS ({witnesses.length})</h3>
            </div>
            <button
              onClick={() => setShowAddWitness(true)}
              className="flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[9px] text-primary hover:bg-primary/20"
            >
              <UserPlus className="h-3 w-3" /> ADD
            </button>
          </div>

          <AnimatePresence>
            {showAddWitness && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2 mb-3 overflow-hidden">
                <input
                  type="text"
                  placeholder="Witness name"
                  value={witnessName}
                  onChange={e => setWitnessName(e.target.value)}
                  className="w-full rounded border border-border bg-secondary/30 px-3 py-1.5 text-xs focus:border-primary focus:outline-none"
                  autoFocus
                />
                <select
                  value={witnessType}
                  onChange={e => setWitnessType(e.target.value)}
                  className="w-full rounded border border-border bg-secondary/30 px-3 py-1.5 text-xs focus:border-primary focus:outline-none"
                >
                  <option value="witness">Witness</option>
                  <option value="expert">Expert Witness</option>
                  <option value="bystander">Bystander</option>
                  <option value="first_responder">First Responder</option>
                </select>
                <div className="flex gap-2">
                  <button onClick={() => setShowAddWitness(false)} className="flex-1 rounded border border-border py-1 text-xs text-muted-foreground hover:bg-secondary/50">Cancel</button>
                  <button onClick={handleAddWitness} disabled={creating || !witnessName.trim()} className="flex-1 rounded bg-primary py-1 text-xs text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                    {creating ? "Adding..." : "Add Witness"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-1.5">
            {witnesses.map(w => (
              <div key={w.id} className="flex items-center justify-between rounded border border-border bg-secondary/10 px-3 py-2">
                <div>
                  <div className="text-xs font-medium">{w.witness_name}</div>
                  <div className="flex items-center gap-2 font-mono text-[9px] text-muted-foreground">
                    <span className="rounded bg-secondary/40 px-1.5 py-0.5">{w.witness_type}</span>
                    <span>DID: {shortHash(w.did_hash)}</span>
                  </div>
                </div>
                <button onClick={() => handleDeleteWitness(w.id)} className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            {witnesses.length === 0 && !showAddWitness && (
              <p className="text-[10px] text-muted-foreground text-center py-3">No witness vaults added</p>
            )}
          </div>
        </div>
      </div>

      {/* Evidence Documents */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-mono text-xs tracking-wider text-muted-foreground">EVIDENCE ARTIFACTS ({documents.length})</h3>
          </div>
          <button
            onClick={() => setShowAddDoc(true)}
            className="flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[9px] text-primary hover:bg-primary/20"
          >
            <Plus className="h-3 w-3" /> ADD
          </button>
        </div>

        <AnimatePresence>
          {showAddDoc && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2 mb-3 overflow-hidden">
              <input
                type="text"
                placeholder="Document name"
                value={docName}
                onChange={e => setDocName(e.target.value)}
                className="w-full rounded border border-border bg-secondary/30 px-3 py-1.5 text-xs focus:border-primary focus:outline-none"
                autoFocus
              />
              <select
                value={docType}
                onChange={e => setDocType(e.target.value)}
                className="w-full rounded border border-border bg-secondary/30 px-3 py-1.5 text-xs focus:border-primary focus:outline-none"
              >
                <option value="general">General</option>
                <option value="medical">Medical Report</option>
                <option value="forensic">Forensic Report</option>
                <option value="legal">Legal Document</option>
                <option value="identity">Identity Verification</option>
                <option value="photo">Photographic Evidence</option>
              </select>
              <div className="flex gap-2">
                <button onClick={() => setShowAddDoc(false)} className="flex-1 rounded border border-border py-1 text-xs text-muted-foreground hover:bg-secondary/50">Cancel</button>
                <button onClick={handleAddDocument} disabled={creating || !docName.trim()} className="flex-1 rounded bg-primary py-1 text-xs text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                  {creating ? "Adding..." : "Add Document"}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-1.5">
          {documents.map(d => (
            <div key={d.id} className="flex items-center justify-between rounded border border-border bg-secondary/10 px-3 py-2">
              <div className="flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                <div>
                  <div className="text-xs font-medium">{d.name}</div>
                  <div className="flex items-center gap-2 font-mono text-[9px] text-muted-foreground">
                    <span className="rounded bg-secondary/40 px-1.5 py-0.5">{d.doc_type}</span>
                    <span>SHA: {shortHash(d.hash)}</span>
                  </div>
                </div>
              </div>
              <Fingerprint className="h-3 w-3 text-primary/50" />
            </div>
          ))}
          {documents.length === 0 && !showAddDoc && (
            <p className="text-[10px] text-muted-foreground text-center py-3">No evidence artifacts filed</p>
          )}
        </div>
      </div>

      {/* Audit footer */}
      <div className="rounded border border-border bg-secondary/10 px-4 py-3 flex items-center gap-3">
        <Shield className="h-4 w-4 text-primary shrink-0" />
        <p className="text-[10px] text-muted-foreground font-mono">
          CASE FOLDER AUDIT: All witness additions, document filings, and vault access events are cryptographically logged.
        </p>
      </div>
    </div>
  );
}
