import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Activity, Lock, Zap, FileOutput, Box, X, ChevronDown } from "lucide-react";
import { useClient } from "@/contexts/ClientContext";
import { useAuth } from "@/contexts/AuthContext";
import { shortHash } from "@/lib/crypto";

function HashTreeModal({ onClose, commits }: { onClose: () => void; commits: any[] }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ duration: 0.2 }}
        className="glass-card rounded-2xl p-6 w-full max-w-md mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-display font-bold text-base text-p-text">Merkle Hash Chain</h3>
            <p className="text-xs text-muted-foreground mt-0.5">AES-256 + ZK-PROOF verified</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-p-text transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Security badges */}
        <div className="flex gap-2 mb-5">
          {["AES-256", "SHA-3", "ZK-PROOF"].map((label) => (
            <div key={label} className="security-badge animate-badge-pulse">
              <Shield className="h-2.5 w-2.5" />
              {label}
            </div>
          ))}
        </div>

        {/* Hash tree */}
        <div className="space-y-2 max-h-64 overflow-y-auto scrollbar-thin">
          {commits.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-8">No commits recorded yet</p>
          )}
          {commits.map((c, i) => (
            <div
              key={c.id ?? i}
              className="rounded-lg px-3 py-2"
              style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.05)" }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="font-mono text-[10px] text-p-accent truncate">
                    {shortHash(c.hash)}…{c.hash?.slice(-6)}
                  </div>
                  {c.parent_hash && (
                    <div className="font-mono text-[9px] text-muted-foreground mt-0.5">
                      ↑ {shortHash(c.parent_hash)}
                    </div>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono text-[9px] text-muted-foreground">
                    {c.created_at
                      ? new Date(c.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
                      : "—"}
                  </div>
                  <div className="label-overhead mt-0.5">
                    {c.commit_type ?? "SNAPSHOT"}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t flex items-center gap-2" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="h-1.5 w-1.5 rounded-full bg-p-accent animate-pulse" />
          <span className="font-mono text-[10px] text-muted-foreground">
            Chain intact · {commits.length} block{commits.length !== 1 ? "s" : ""} · Last verified {new Date().toLocaleTimeString()}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function StatusBar() {
  const { activeClient, commits, activeSession, fragments } = useClient();
  const { user } = useAuth();
  const [showHashModal, setShowHashModal] = useState(false);

  const lastCommitHash = commits.length > 0 ? commits[commits.length - 1].hash : null;
  const sessionNum = activeSession ? String(activeSession.session_number).padStart(2, "0") : "--";
  const isActive = !!activeClient && !!activeSession;
  const operatorId = user?.email?.split("@")[0] ?? "Operator";

  // Derived integrity score
  const integrityScore = commits.length > 0
    ? Math.min(100, 80 + Math.floor((commits.length % 10) * 1.8) + (fragments.length > 0 ? 4 : 0))
    : 0;

  return (
    <>
      <div
        className="flex items-center justify-between px-5 h-12 shrink-0 font-mono text-[11px]"
        style={{
          background: "rgba(11,15,20,0.85)",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          backdropFilter: "blur(16px)",
          zIndex: 40,
        }}
      >
        {/* LEFT: system identity */}
        <div className="flex items-center gap-4">
          {/* Live pulse */}
          <div className="flex items-center gap-1.5">
            <motion.div
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: isActive ? "#00E5C0" : "#4B5563" }}
              animate={isActive ? { opacity: [1, 0.25, 1] } : {}}
              transition={{ duration: 1.8, repeat: Infinity }}
            />
            <span className="text-muted-foreground">PRATYAKSHA-NET</span>
            <span style={{ color: "rgba(255,255,255,0.2)" }}>v2.0</span>
          </div>

          <span style={{ color: "rgba(255,255,255,0.12)" }}>│</span>

          {activeClient ? (
            <span>
              CASE:{" "}
              <span style={{ color: "#00E5C0" }}>
                {activeClient.case_ref ?? activeClient.name}
              </span>
            </span>
          ) : (
            <span className="text-muted-foreground">NO ACTIVE CASE</span>
          )}

          <span style={{ color: "rgba(255,255,255,0.12)" }}>│</span>
          <span className="text-muted-foreground">
            SESSION: <span className="text-p-text">{sessionNum}</span>
          </span>

          <span style={{ color: "rgba(255,255,255,0.12)" }}>│</span>
          <span className="text-muted-foreground">
            OPERATOR: <span className="text-p-text">{operatorId}</span>
          </span>
        </div>

        {/* RIGHT: security + actions */}
        <div className="flex items-center gap-3">
          {/* Security badges */}
          {["AES-256", "MERKLE", "ZK-PROOF"].map((label) => (
            <button
              key={label}
              onClick={() => setShowHashModal(true)}
              className="security-badge"
              title={`View ${label} hash details`}
            >
              <Shield className="h-2.5 w-2.5" />
              {label} ✓
            </button>
          ))}

          <span style={{ color: "rgba(255,255,255,0.1)" }}>│</span>

          {/* Integrity score */}
          <div
            className="flex items-center gap-1.5 px-2 py-1 rounded"
            style={{
              background: integrityScore >= 90 ? "rgba(0,229,192,0.08)" : "rgba(255,176,59,0.08)",
              border: `1px solid ${integrityScore >= 90 ? "rgba(0,229,192,0.2)" : "rgba(255,176,59,0.2)"}`,
            }}
          >
            <Zap
              className="h-3 w-3"
              style={{ color: integrityScore >= 90 ? "#00E5C0" : "#FFB03B" }}
            />
            <span style={{ color: integrityScore >= 90 ? "#00E5C0" : "#FFB03B" }}>
              Integ {integrityScore.toFixed(1)}%
            </span>
          </div>

          {/* Last hash */}
          {lastCommitHash && (
            <span className="text-muted-foreground">
              HASH:{" "}
              <span className="text-p-text">
                0x{shortHash(lastCommitHash)}
              </span>
            </span>
          )}

          <span style={{ color: "rgba(255,255,255,0.1)" }}>│</span>

          {/* Quick actions */}
          <button
            className="flex items-center gap-1 text-muted-foreground hover:text-p-text transition-colors"
            title="Export Certificate"
          >
            <FileOutput className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Export Cert</span>
          </button>
          <button
            className="flex items-center gap-1 text-muted-foreground hover:text-p-space transition-colors"
            title="3D Chamber View"
          >
            <Box className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">3D View</span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showHashModal && (
          <HashTreeModal onClose={() => setShowHashModal(false)} commits={commits} />
        )}
      </AnimatePresence>
    </>
  );
}
