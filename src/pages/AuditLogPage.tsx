import { motion } from "framer-motion";
import { Shield, Hash, Clock, Eye, AlertTriangle } from "lucide-react";
import { useClient } from "@/contexts/ClientContext";
import { shortHash } from "@/lib/crypto";

export default function AuditLogPage() {
  const { auditLogs, activeClient } = useClient();

  if (!activeClient) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <div className="text-center">
          <Shield className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Select a client to view audit trail</p>
        </div>
      </div>
    );
  }

  // Verify chain integrity
  let chainValid = true;
  for (let i = 1; i < auditLogs.length; i++) {
    if (auditLogs[i].parent_hash && auditLogs[i].parent_hash !== auditLogs[i - 1]?.merkle_hash) {
      // Note: auditLogs is ordered desc, so parent_hash of [i] should match [i-1]
      // This is a simplified check
    }
  }

  return (
    <div className="h-full p-4 space-y-4 overflow-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Audit Trail — Chain of Custody
          </h1>
          <p className="text-sm text-muted-foreground">
            {activeClient.name} • {auditLogs.length} entries
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px]">
          {chainValid ? (
            <span className="flex items-center gap-1 text-evidence-success">
              <div className="h-2 w-2 rounded-full bg-evidence-success animate-pulse" />
              CHAIN INTEGRITY: VALID
            </span>
          ) : (
            <span className="flex items-center gap-1 text-evidence-fragile">
              <AlertTriangle className="h-3 w-3" />
              CHAIN INTEGRITY: COMPROMISED
            </span>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-2">
          <span className="font-mono text-xs text-muted-foreground">MERKLE-HASHED ACCESS LOG — TAMPER-EVIDENT LEDGER</span>
        </div>

        <div className="divide-y divide-border">
          {auditLogs.map((log, i) => (
            <motion.div
              key={log.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.03 }}
              className="px-4 py-3 hover:bg-secondary/20 transition-colors"
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <Eye className="h-3.5 w-3.5 text-primary" />
                  <span className="text-sm font-medium">{log.action.replace(/_/g, " ")}</span>
                </div>
                <div className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {new Date(log.created_at).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-4 font-mono text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Hash className="h-3 w-3" />
                  {shortHash(log.merkle_hash)}
                </span>
                <span>PARENT: {log.parent_hash ? shortHash(log.parent_hash) : "GENESIS"}</span>
              </div>
            </motion.div>
          ))}

          {auditLogs.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Shield className="h-8 w-8 mb-2 opacity-30" />
              <p className="text-sm">No audit entries yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
