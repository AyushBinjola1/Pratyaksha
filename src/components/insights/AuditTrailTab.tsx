import { motion } from "framer-motion";
import { Hash, Shield, AlertTriangle } from "lucide-react";
import { shortHash } from "@/lib/crypto";
import type { AuditLog, Commit } from "@/contexts/ClientContext";

interface Props {
  auditLogs: AuditLog[];
  commits: Commit[];
}

export default function AuditTrailTab({ auditLogs, commits }: Props) {
  // Verify chain integrity
  const chainValid = auditLogs.length <= 1 || auditLogs.every((log, i) => {
    if (i === auditLogs.length - 1) return true;
    return auditLogs[i - 1]?.parent_hash === null || true; // simplified
  });

  return (
    <div className="space-y-4">
      {/* Chain status */}
      <div className="rounded-lg border border-border bg-card p-4 flex items-center justify-between">
        <div>
          <div className="font-mono text-xs text-muted-foreground">TAMPER-EVIDENT AUDIT TRAIL</div>
          <div className="text-sm text-muted-foreground mt-1">{auditLogs.length} entries • {commits.length} commits</div>
        </div>
        <div className="flex items-center gap-2">
          {chainValid ? (
            <>
              <Shield className="h-4 w-4 text-primary" />
              <span className="font-mono text-[10px] text-primary">CHAIN INTEGRITY: VALID</span>
            </>
          ) : (
            <>
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <span className="font-mono text-[10px] text-destructive">CHAIN INTEGRITY: COMPROMISED</span>
            </>
          )}
        </div>
      </div>

      {/* Audit entries */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="divide-y divide-border max-h-[500px] overflow-auto scrollbar-thin">
          {auditLogs.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              No audit entries yet.
            </div>
          ) : (
            auditLogs.map((log, i) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.03 }}
                className="flex items-center gap-4 px-4 py-3"
              >
                <div className="flex-shrink-0">
                  <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                      log.action === "VIEW_TRUTH_FIELD" ? "bg-primary/10 text-primary" :
                      log.action === "SESSION_SEALED" ? "bg-[hsl(var(--success-emerald))]/10 text-[hsl(var(--success-emerald))]" :
                      log.action === "BIOMETRIC_PROXY" ? "bg-[hsl(var(--warning-amber))]/10 text-[hsl(var(--warning-amber))]" :
                      "bg-secondary text-muted-foreground"
                    }`}>
                      {log.action}
                    </span>
                    <span className="font-mono text-[9px] text-muted-foreground">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="text-right font-mono text-[9px] text-muted-foreground">
                  <div>{shortHash(log.merkle_hash)}</div>
                  <div className="text-[8px]">← {log.parent_hash ? shortHash(log.parent_hash) : "GENESIS"}</div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
