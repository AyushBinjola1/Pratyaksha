import { motion } from "framer-motion";
import { Shield, Activity } from "lucide-react";
import { useClient } from "@/contexts/ClientContext";
import { shortHash } from "@/lib/crypto";

export function StatusBar() {
  const { activeClient, commits, activeSession, fragments } = useClient();

  const lastCommitHash = commits.length > 0 ? commits[commits.length - 1].hash : null;
  const sessionLabel = activeSession ? `SES-${activeSession.session_number}` : "NO SESSION";
  const isActive = !!activeClient && !!activeSession;

  return (
    <div className="flex items-center justify-between border-b border-border bg-card/50 px-4 py-1.5 font-mono text-[10px] text-muted-foreground">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <motion.div
            className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-evidence-success" : "bg-muted-foreground"}`}
            animate={isActive ? { opacity: [1, 0.3, 1] } : {}}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <span>SYSTEM: {isActive ? "RECORDING" : "STANDBY"}</span>
        </div>
        <span className="text-border">│</span>
        <div className="flex items-center gap-1">
          <Shield className="h-3 w-3" />
          <span>{sessionLabel}</span>
        </div>
        {activeClient && (
          <>
            <span className="text-border">│</span>
            <span className="text-primary">{activeClient.name}</span>
          </>
        )}
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1">
          <Activity className="h-3 w-3" />
          <span>LAST HASH: {lastCommitHash ? shortHash(lastCommitHash) : "NONE"}</span>
        </div>
        <span className="text-border">│</span>
        <span>MERKLE: {commits.length > 0 ? "VALID" : "PENDING"}</span>
        <span className="text-border">│</span>
        <span>FRAGS: {fragments.length}</span>
      </div>
    </div>
  );
}
