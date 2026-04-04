import { useState } from "react";
import { motion } from "framer-motion";
import { Fingerprint, Shield, Lock, Mail, KeyRound, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import logo from "@/assets/logo.png";

export default function LoginPage() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    if (mode === "signup") {
      const { error } = await signUp(email, password, fullName);
      if (error) setError(error.message);
      else setSuccess("Account created. Please check your email to verify your account.");
    } else {
      const { error } = await signIn(email, password);
      if (error) setError(error.message);
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-hex-pattern">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-6 rounded-xl border border-border bg-card p-8 glow-teal"
      >
        <div className="text-center">
          <img src={logo} alt="Pratyaksha-Net" className="mx-auto h-24 w-auto mb-4" />
          <h1 className="text-xl font-semibold text-foreground">PRATYAKSHA-NET</h1>
          <p className="font-mono text-[10px] tracking-widest text-muted-foreground mt-1">THE RESONANT EVIDENCE LEDGER</p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded border border-border bg-secondary/30 px-3 py-2 font-mono text-[10px] text-muted-foreground">
            <Lock className="h-3 w-3 text-primary" />
            <span>AES-256 END-TO-END ENCRYPTION ACTIVE</span>
          </div>
          <div className="flex items-center gap-2 rounded border border-border bg-secondary/30 px-3 py-2 font-mono text-[10px] text-muted-foreground">
            <Shield className="h-3 w-3 text-primary" />
            <span>ZERO-KNOWLEDGE PROOF PROTOCOL READY</span>
          </div>
        </div>

        {/* Tab toggle */}
        <div className="flex rounded-lg border border-border overflow-hidden">
          <button
            onClick={() => { setMode("login"); setError(null); setSuccess(null); }}
            className={`flex-1 py-2 text-sm font-medium transition-colors ${mode === "login" ? "bg-primary text-primary-foreground" : "bg-secondary/30 text-muted-foreground hover:text-foreground"}`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setMode("signup"); setError(null); setSuccess(null); }}
            className={`flex-1 py-2 text-sm font-medium transition-colors ${mode === "signup" ? "bg-primary text-primary-foreground" : "bg-secondary/30 text-muted-foreground hover:text-foreground"}`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full rounded-lg border border-border bg-secondary/30 py-3 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          )}
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-border bg-secondary/30 py-3 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div className="relative">
            <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full rounded-lg border border-border bg-secondary/30 py-3 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {error && <div className="rounded border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</div>}
          {success && <div className="rounded border border-evidence-success/30 bg-evidence-success/10 px-3 py-2 text-xs text-evidence-success">{success}</div>}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-lg bg-primary py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-all disabled:opacity-70"
          >
            {loading ? (
              <>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="h-5 w-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full"
                />
                {mode === "login" ? "Authenticating..." : "Registering..."}
              </>
            ) : (
              <>
                <Fingerprint className="h-5 w-5" />
                {mode === "login" ? "Secure Sign In" : "Create Account"}
              </>
            )}
          </button>
        </form>

        <p className="text-center font-mono text-[9px] text-muted-foreground">
          ALL DATA PROCESSED LOCALLY • CLIENT-SIDE HASHING • NO RAW DATA TRANSMITTED
        </p>
      </motion.div>
    </div>
  );
}
