import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Lock, CheckCircle } from "lucide-react";
import { sha256 } from "@/lib/crypto";
import { Checkbox } from "@/components/ui/checkbox";
import { Fragment } from "@/contexts/ClientContext";

interface Props {
  fragments: Fragment[];
  sessionNumber: number;
  onSeal: (hash: string) => void;
}

export default function AttestationSeal({ fragments, sessionNumber, onSeal }: Props) {
  const [attested, setAttested] = useState(false);
  const [sealing, setSealing] = useState(false);
  const [sealHash, setSealHash] = useState<string | null>(null);

  const handleSeal = async () => {
    if (!attested || fragments.length === 0) return;
    setSealing(true);

    // Hash the session data
    const payload = fragments
      .map((f) => `${f.type}:${f.x.toFixed(2)},${f.y.toFixed(2)},${f.z.toFixed(2)}:${f.confidence}`)
      .join("|");
    const hash = await sha256(payload);

    await new Promise((r) => setTimeout(r, 1500)); // Seal animation delay
    setSealHash(hash);
    setSealing(false);
    onSeal(hash);
  };

  if (sealHash) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-lg border border-primary/30 bg-card p-5 text-center"
      >
        {/* Wax seal animation */}
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
          className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border-2 border-primary glow-teal-strong"
          style={{ background: "radial-gradient(circle, hsl(174 70% 50% / 0.2), hsl(216 50% 14%))" }}
        >
          <CheckCircle className="h-10 w-10 text-primary" />
        </motion.div>
        <h3 className="text-sm font-semibold text-foreground mb-1">Session {sessionNumber} Sealed</h3>
        <p className="font-mono text-[10px] text-primary/70 break-all mb-2">{sealHash}</p>
        <p className="text-[11px] text-muted-foreground">
          This cryptographic seal proves the integrity of {fragments.length} fragments.
        </p>
      </motion.div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <Lock className="h-4 w-4 text-primary" />
        <span className="font-mono text-xs tracking-wider text-muted-foreground">DIGITAL ATTESTATION</span>
      </div>

      <div className="rounded border border-border bg-secondary/20 p-3">
        <div className="font-mono text-[10px] text-muted-foreground mb-2">SESSION {sessionNumber} SUMMARY</div>
        <div className="grid grid-cols-2 gap-1 text-[11px]">
          <span className="text-muted-foreground">Fragments:</span>
          <span className="text-foreground">{fragments.length}</span>
          <span className="text-muted-foreground">Types:</span>
          <span className="text-foreground">
            {[...new Set(fragments.map((f) => f.type))].join(", ") || "—"}
          </span>
        </div>
      </div>

      <label className="flex items-start gap-2 cursor-pointer">
        <Checkbox
          checked={attested}
          onCheckedChange={(v) => setAttested(v === true)}
          className="mt-0.5"
        />
        <span className="text-[11px] text-muted-foreground leading-tight">
          I attest that these fragments represent my current sensory recollection.
        </span>
      </label>

      <button
        onClick={handleSeal}
        disabled={!attested || fragments.length === 0 || sealing}
        className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {sealing ? (
          <>
            <motion.div
              className="h-4 w-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            Sealing...
          </>
        ) : (
          <>
            <Shield className="h-4 w-4" />
            Secure Seal
          </>
        )}
      </button>
    </div>
  );
}
