import { Shield, Lock, Fingerprint, Zap } from "lucide-react";
import { motion } from "framer-motion";

type BadgeType = "encryption" | "merkle" | "zkp" | "local";

const config: Record<BadgeType, { icon: typeof Shield; label: string; detail: string }> = {
  encryption: { icon: Lock, label: "AES-256", detail: "End-to-End Encrypted" },
  merkle: { icon: Shield, label: "MERKLE", detail: "Hash-Validated" },
  zkp: { icon: Fingerprint, label: "ZK-PROOF", detail: "Zero-Knowledge Verified" },
  local: { icon: Zap, label: "LOCAL", detail: "Client-Side Processing" },
};

export function SecurityBadge({ type, compact = false }: { type: BadgeType; compact?: boolean }) {
  const { icon: Icon, label, detail } = config[type];

  if (compact) {
    return (
      <motion.div
        className="flex items-center gap-1.5 rounded-sm border border-border px-2 py-0.5 font-mono text-[10px] text-primary"
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        <Icon className="h-3 w-3" />
        <span>{label}</span>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="flex items-center gap-2 rounded border border-border bg-secondary/50 px-3 py-1.5 font-mono text-xs"
      animate={{ boxShadow: ["0 0 10px hsl(174 70% 50% / 0.05)", "0 0 20px hsl(174 70% 50% / 0.15)", "0 0 10px hsl(174 70% 50% / 0.05)"] }}
      transition={{ duration: 3, repeat: Infinity }}
    >
      <Icon className="h-3.5 w-3.5 text-primary" />
      <div>
        <div className="text-primary">{label}</div>
        <div className="text-muted-foreground text-[10px]">{detail}</div>
      </div>
    </motion.div>
  );
}
