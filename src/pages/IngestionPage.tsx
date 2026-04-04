import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Ear, Wind, Hand, Eye, Plus, Trash2, Layers, FolderPlus, Activity, User, Mic, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useClient } from "@/contexts/ClientContext";
import SomaticGrid3D from "@/components/SomaticGrid3D";
import AttestationSeal from "@/components/AttestationSeal";
import OnboardingTour from "@/components/OnboardingTour";
import ContextualScaffolding from "@/components/ContextualScaffolding";
import TemporalAnchorSelect from "@/components/TemporalAnchorSelect";
import EnvironmentTemplate, { EnvironmentConfig, EnvironmentAnchor } from "@/components/EnvironmentTemplate";
import VoiceIngestion from "@/components/VoiceIngestion";
import type { VoiceExtractedFragment } from "@/lib/voiceExtraction";

type FragmentType = "sound" | "smell" | "haptic" | "visual" | "actor";

interface ScaffoldData {
  dateFrom: string;
  dateTo: string;
  place: string;
  actorCount: number;
  incidentType: string;
}

const fragmentConfig: Record<FragmentType, { icon: typeof Ear; color: string; label: string }> = {
  sound: { icon: Ear, color: "text-blue-400", label: "Sound" },
  smell: { icon: Wind, color: "text-emerald-400", label: "Smell" },
  haptic: { icon: Hand, color: "text-amber-400", label: "Haptic" },
  visual: { icon: Eye, color: "text-purple-400", label: "Visual" },
  actor: { icon: User, color: "text-red-400", label: "Actor" },
};

function BilateralAnchor() {
  return (
    <div className="flex items-center gap-6">
      <motion.div
        className="h-4 w-4 rounded-full bg-primary/60"
        animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
      />
      <span className="font-mono text-[10px] text-muted-foreground">BILATERAL GROUNDING ACTIVE</span>
      <motion.div
        className="h-4 w-4 rounded-full bg-primary/60"
        animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: 0.75 }}
      />
    </div>
  );
}

export default function IngestionPage() {
  const {
    activeClient, activeSession, sessions,
    fragments, addFragment, addFragmentsBatch, updateFragment, deleteFragment,
    createSession, setActiveSession, addCommit, logAudit,
  } = useClient();

  const [activeType, setActiveType] = useState<FragmentType>("sound");
  const [selectedFragment, setSelectedFragment] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(() => {
    return !localStorage.getItem("pratyaksha_onboarded");
  });
  const [forensicSessionActive, setForensicSessionActive] = useState(false);
  const [keystrokeLatencies, setKeystrokeLatencies] = useState<number[]>([]);
  const [showScaffolding, setShowScaffolding] = useState(false);
  const [showEnvironment, setShowEnvironment] = useState(false);
  const [showVoiceIngestion, setShowVoiceIngestion] = useState(false);
  const [temporalAnchor, setTemporalAnchor] = useState("");
  const [environmentConfig, setEnvironmentConfig] = useState<EnvironmentConfig | null>(null);
  const [pendingScaffoldData, setPendingScaffoldData] = useState<ScaffoldData | null>(null);
  const [voicePreviewFragments, setVoicePreviewFragments] = useState<VoiceExtractedFragment[]>([]);
  const [selectedWitnessId, setSelectedWitnessId] = useState<string | null>(null);
  const [witnessVaults, setWitnessVaults] = useState<{ id: string; witness_name: string; witness_type: string }[]>([]);
  const lastKeystroke = useRef(0);

  const biometricRef = useRef<{ touchStart: number; touchDuration: number }>({
    touchStart: 0,
    touchDuration: 0,
  });

  useEffect(() => {
    const handler = () => {
      const now = performance.now();
      if (lastKeystroke.current > 0) {
        const latency = now - lastKeystroke.current;
        setKeystrokeLatencies((prev) => [...prev.slice(-50), latency]);
      }
      lastKeystroke.current = now;
    };
    window.addEventListener("keydown", handler);
    window.addEventListener("pointerdown", handler);
    return () => {
      window.removeEventListener("keydown", handler);
      window.removeEventListener("pointerdown", handler);
    };
  }, []);

  // Load witness vaults for the active client
  useEffect(() => {
    if (!activeClient) { setWitnessVaults([]); return; }
    (async () => {
      const { data } = await (supabase.from("witness_vaults") as any)
        .select("id, witness_name, witness_type")
        .eq("client_id", activeClient.id);
      setWitnessVaults(data || []);
    })();
  }, [activeClient?.id]);

  const avgLatency = keystrokeLatencies.length > 0
    ? keystrokeLatencies.reduce((a, b) => a + b, 0) / keystrokeLatencies.length
    : 0;

  const sessionFragments = activeSession
    ? fragments.filter((f) => f.session_id === activeSession.id)
    : [];

  useEffect(() => {
    if (!activeSession?.environment_preset) {
      setEnvironmentConfig(null);
      return;
    }

    setEnvironmentConfig({
      preset: activeSession.environment_preset,
      anchors: Array.isArray(activeSession.environment_anchors) ? activeSession.environment_anchors : [],
    });
  }, [activeSession?.id, activeSession?.environment_preset, activeSession?.environment_anchors]);

  const handlePlaceFragment = useCallback(
    async (x: number, y: number, z: number) => {
      if (!activeSession) return;
      const touchDuration = biometricRef.current.touchDuration || 0;
      const f = await addFragment({
        type: activeType as any,
        x, y, z,
        confidence: 0.7,
        label: `${fragmentConfig[activeType].label} Fragment`,
        temporal_anchor: temporalAnchor || null,
      });
      if (f) {
        setSelectedFragment(f.id);
        if (touchDuration > 0) {
          await logAudit("BIOMETRIC_PROXY", {
            fragment_id: f.id,
            touch_duration_ms: Math.round(touchDuration),
            avg_keystroke_latency_ms: Math.round(avgLatency),
            pressure_simulated: Math.min(1, touchDuration / 2000),
          });
        }
      }
    },
    [activeType, activeSession, addFragment, avgLatency, logAudit, temporalAnchor]
  );

  const handleConfidenceChange = async (id: string, confidence: number) => {
    await updateFragment(id, { confidence });
  };

  const handleDelete = useCallback(async (id: string) => {
    await deleteFragment(id);
    if (selectedFragment === id) setSelectedFragment(null);
  }, [deleteFragment, selectedFragment]);

  const handleNewSession = async () => {
    setShowScaffolding(true);
  };

  const handleScaffoldComplete = async (data: { dateFrom: string; dateTo: string; place: string; actorCount: number; incidentType: string }) => {
    setShowScaffolding(false);
    setPendingScaffoldData(data);
    setShowEnvironment(true);
  };

  const createContextualSession = useCallback(async (config: EnvironmentConfig | null) => {
    const scaffoldData = pendingScaffoldData;
    const session = await createSession({
      scaffold_date_from: scaffoldData?.dateFrom || null,
      scaffold_date_to: scaffoldData?.dateTo || null,
      scaffold_place: scaffoldData?.place || null,
      scaffold_actor_count: scaffoldData?.actorCount ?? 0,
      incident_type: scaffoldData?.incidentType || null,
      environment_preset: config?.preset || null,
      environment_anchors: config?.anchors || [],
      witness_vault_id: selectedWitnessId || null,
    });

    if (!session) return null;

    await logAudit("SCAFFOLD_SET", {
      session_id: session.id,
      incident_type: scaffoldData?.incidentType,
      place: scaffoldData?.place,
      environment_preset: config?.preset || null,
      anchor_count: config?.anchors.length || 0,
      anchor_labels: config?.anchors.map((anchor: EnvironmentAnchor) => anchor.label) || [],
      merkle_root: session.merkle_root,
    });

    setPendingScaffoldData(null);
    setEnvironmentConfig(
      config
        ? config
        : session.environment_preset
          ? {
              preset: session.environment_preset,
              anchors: Array.isArray(session.environment_anchors) ? session.environment_anchors : [],
            }
          : null
    );
    setForensicSessionActive(true);

    return session;
  }, [createSession, logAudit, pendingScaffoldData]);

  const handleEnvironmentSelect = async (config: EnvironmentConfig) => {
    setShowEnvironment(false);
    await createContextualSession(config);
  };

  const handleEnvironmentSkip = async () => {
    setShowEnvironment(false);
    await createContextualSession(null);
  };

  const handleScaffoldSkip = async () => {
    setShowScaffolding(false);
    setShowEnvironment(true);
  };

  const handleStartForensicSession = () => {
    setForensicSessionActive(true);
    setKeystrokeLatencies([]);
    lastKeystroke.current = 0;
    biometricRef.current = { touchStart: 0, touchDuration: 0 };
  };

  const handleSeal = async (hash: string) => {
    setForensicSessionActive(false);
    await addCommit(`Session sealed. Hash: ${hash.substring(0, 16)}`);
    await logAudit("SESSION_SEALED", {
      session_id: activeSession?.id,
      seal_hash: hash,
      fragment_count: sessionFragments.length,
      avg_keystroke_latency_ms: Math.round(avgLatency),
      environment_preset: environmentConfig?.preset,
    });
  };

  const handleOnboardingComplete = () => {
    localStorage.setItem("pratyaksha_onboarded", "true");
    setShowOnboarding(false);
  };

  const handleVoiceFragments = async (proposedFragments: any[]) => {
    const created = await addFragmentsBatch(
      proposedFragments.map((pf) => ({
        type: pf.type,
        x: pf.x,
        y: pf.y,
        z: pf.z,
        confidence: pf.confidence,
        label: pf.label,
        temporal_anchor: pf.temporalAnchor || null,
      }))
    );

    if (created.length > 0) {
      setSelectedFragment(created[created.length - 1].id);
    }

    setVoicePreviewFragments([]);

    await logAudit("VOICE_INGESTION", {
      session_id: activeSession?.id,
      fragment_count: created.length,
    });
  };

  useEffect(() => {
    if (!selectedFragment) return;

    const handleFragmentShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName;
      const isTypingTarget =
        target?.isContentEditable ||
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT";

      if (isTypingTarget) return;

      if (event.key === "Escape") {
        setSelectedFragment(null);
        return;
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        void handleDelete(selectedFragment);
      }
    };

    window.addEventListener("keydown", handleFragmentShortcut);
    return () => window.removeEventListener("keydown", handleFragmentShortcut);
  }, [handleDelete, selectedFragment]);

  const selected = sessionFragments.find((f) => f.id === selectedFragment);
  const selectedConfig = selected ? fragmentConfig[selected.type as FragmentType] : null;

  if (!activeClient) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <div className="text-center">
          <Layers className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Select a client from Chamber Overview</p>
          <p className="text-xs mt-1">Navigate to the Chamber tab to select an Epistemic Vault</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <AnimatePresence>
        {showOnboarding && <OnboardingTour onComplete={handleOnboardingComplete} />}
      </AnimatePresence>

      <AnimatePresence>
        {showScaffolding && (
          <ContextualScaffolding onComplete={handleScaffoldComplete} onSkip={handleScaffoldSkip} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEnvironment && (
          <EnvironmentTemplate onSelect={handleEnvironmentSelect} onSkip={handleEnvironmentSkip} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showVoiceIngestion && (
          <VoiceIngestion
            environmentPreset={activeSession?.environment_preset || environmentConfig?.preset}
            environmentAnchors={environmentConfig?.anchors || []}
            onAcceptFragments={handleVoiceFragments}
            onPreviewFragmentsChange={setVoicePreviewFragments}
            onClose={() => {
              setVoicePreviewFragments([]);
              setShowVoiceIngestion(false);
            }}
          />
        )}
      </AnimatePresence>

      <div className="flex h-full gap-4 p-4">
        {/* Left panel */}
        <div className="flex w-64 flex-col gap-3 overflow-auto scrollbar-thin">
          {/* Session selector */}
          <div className="rounded-lg border border-border bg-card p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[10px] text-muted-foreground">SESSION</span>
              <button
                onClick={handleNewSession}
                className="flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[9px] text-primary hover:bg-primary/20 transition-colors"
              >
                <FolderPlus className="h-3 w-3" /> NEW
              </button>
            </div>
            <div className="flex gap-1 flex-wrap">
              {sessions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActiveSession(s)}
                  className={`rounded px-2 py-1 font-mono text-[10px] transition-colors ${
                    activeSession?.id === s.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary/30 text-muted-foreground hover:bg-secondary/60"
                  }`}
                >
                  S{s.session_number}
                </button>
              ))}
              {sessions.length === 0 && (
                <button
                  onClick={handleNewSession}
                  className="flex-1 rounded border border-dashed border-border py-2 font-mono text-[10px] text-muted-foreground hover:border-primary/30 hover:text-primary transition-colors"
                >
                  Start Session 1
                </button>
              )}
            </div>
          </div>

          {/* Witness indicator for active session */}
          {activeSession?.witness_vault_id && (
            <div className="rounded-lg border border-evidence-warning/30 bg-evidence-warning/10 px-3 py-2">
              <span className="font-mono text-[9px] text-evidence-warning">
                WITNESS SESSION: {witnessVaults.find(w => w.id === activeSession.witness_vault_id)?.witness_name || "Unknown"}
              </span>
            </div>
          )}

          {/* Witness selector for new sessions */}
          {witnessVaults.length > 0 && (
            <div className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-center gap-2 mb-2">
                <Users className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="font-mono text-[10px] text-muted-foreground">RECORD AS</span>
              </div>
              <select
                value={selectedWitnessId || "subject"}
                onChange={(e) => setSelectedWitnessId(e.target.value === "subject" ? null : e.target.value)}
                className="w-full rounded border border-border bg-secondary/30 px-2 py-1.5 font-mono text-[10px] text-foreground focus:border-primary focus:outline-none"
              >
                <option value="subject">Primary Subject</option>
                {witnessVaults.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.witness_name} ({w.witness_type})
                  </option>
                ))}
              </select>
              {selectedWitnessId && (
                <p className="mt-1 font-mono text-[8px] text-evidence-warning">
                  Next session will record witness testimony
                </p>
              )}
            </div>
          )}

          {activeSession && !forensicSessionActive && (
            <button
              onClick={handleStartForensicSession}
              className="flex items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 font-mono text-xs text-primary hover:bg-primary/20 transition-colors"
            >
              <Activity className="h-3.5 w-3.5" />
              Start Forensic Session
            </button>
          )}

          {forensicSessionActive && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-2 text-center">
              <span className="font-mono text-[10px] text-primary animate-pulse">FORENSIC RECORDING ACTIVE</span>
              <div className="mt-1 font-mono text-[9px] text-muted-foreground">
                Latency: {avgLatency.toFixed(0)}ms | Touch: {biometricRef.current.touchDuration.toFixed(0)}ms
              </div>
            </div>
          )}

          {/* Voice ingestion button */}
          {activeSession && forensicSessionActive && (
            <button
              onClick={() => setShowVoiceIngestion(true)}
              className="flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 py-2 font-mono text-xs text-muted-foreground hover:border-primary/30 hover:text-primary transition-colors"
            >
              <Mic className="h-3.5 w-3.5" />
              Record Testimony
            </button>
          )}

          {activeSession && forensicSessionActive && (
            <div className="rounded-lg border border-border bg-card p-3">
              <h3 className="mb-2 font-mono text-xs tracking-wider text-muted-foreground">VOICE PIPELINE</h3>
              <div className="space-y-2 text-[10px] leading-5 text-muted-foreground">
                <p>1. Record or paste testimony.</p>
                <p>2. Local extraction proposes sensory fragments instantly.</p>
                <p>3. Preview nodes appear on the 3D environment before they are sealed.</p>
                <p>4. Background refinement sharpens labels and placement without freezing the interface.</p>
              </div>
            </div>
          )}

          {/* Temporal Anchor selector */}
          {activeSession && forensicSessionActive && (
            <div className="rounded-lg border border-border bg-card p-3">
              <TemporalAnchorSelect value={temporalAnchor} onChange={setTemporalAnchor} />
            </div>
          )}

          {/* Environment info */}
          {environmentConfig && (
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
              <span className="font-mono text-[9px] text-primary">ENVIRONMENT: {environmentConfig.preset.toUpperCase()}</span>
              <div className="mt-1 text-[9px] text-muted-foreground">
                {environmentConfig.anchors.length} reference anchors
              </div>
            </div>
          )}

          {/* Fragment type selector */}
          <div className="rounded-lg border border-border bg-card p-3">
            <h3 className="mb-2 font-mono text-xs tracking-wider text-muted-foreground">SENSORY INPUT TYPE</h3>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(fragmentConfig) as FragmentType[]).map((type) => {
                const cfg = fragmentConfig[type];
                const Icon = cfg.icon;
                return (
                  <button
                    key={type}
                    onClick={() => setActiveType(type)}
                    className={`flex flex-col items-center gap-1 rounded-lg border p-2.5 text-xs transition-all ${
                      activeType === type
                        ? "border-primary bg-primary/10 glow-teal"
                        : "border-border bg-secondary/30 hover:bg-secondary/60"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${cfg.color}`} />
                    <span className="text-[10px]">{cfg.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-3">
            <h3 className="mb-2 font-mono text-xs tracking-wider text-muted-foreground">BILATERAL ANCHOR</h3>
            <BilateralAnchor />
            <p className="mt-2 text-[9px] text-muted-foreground">
              Focus on the alternating pulses. This mimics EMDR bilateral stimulation.
            </p>
          </div>

          {/* Selected fragment details */}
          <AnimatePresence>
            {selected && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="rounded-lg border border-border bg-card p-3"
              >
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-mono text-xs tracking-wider text-muted-foreground">FRAGMENT DATA</h3>
                  <button onClick={() => handleDelete(selected.id)} className="text-destructive hover:text-destructive/80">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-2 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">TYPE</span>
                    <span className={fragmentConfig[selected.type as FragmentType]?.color || "text-foreground"}>{selected.type.toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">X,Y,Z</span>
                    <span>{selected.x.toFixed(1)}, {selected.y.toFixed(1)}, {selected.z.toFixed(0)}</span>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-muted-foreground">CONFIDENCE</span>
                      <span className="text-primary">{selected.confidence.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0" max="1" step="0.01"
                      value={selected.confidence}
                      onChange={(e) => handleConfidenceChange(selected.id, parseFloat(e.target.value))}
                      className="w-full accent-primary"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Fragment count */}
          <div className="rounded-lg border border-border bg-card p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[10px] text-muted-foreground">FRAGMENTS: {sessionFragments.length}</span>
            </div>
            <div className="flex gap-2">
              {(Object.keys(fragmentConfig) as FragmentType[]).map((type) => {
                const count = sessionFragments.filter((f) => f.type === type).length;
                if (count === 0 && type === "actor") return null;
                return (
                  <div key={type} className="flex items-center gap-1 font-mono text-[10px]">
                    <div className={`h-2 w-2 rounded-full ${type === "sound" ? "bg-blue-400" : type === "smell" ? "bg-emerald-400" : type === "haptic" ? "bg-amber-400" : type === "actor" ? "bg-red-400" : "bg-purple-400"}`} />
                    <span>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Attestation & Seal */}
          {activeSession && sessionFragments.length > 0 && forensicSessionActive && (
            <AttestationSeal
              fragments={sessionFragments}
              sessionNumber={activeSession.session_number}
              onSeal={handleSeal}
            />
          )}
        </div>

        {/* Main 3D grid */}
        <div className="flex flex-1 min-h-[36rem] flex-col rounded-lg border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <div className="flex items-center gap-2">
              <Plus className="h-3.5 w-3.5 text-primary" />
              <span className="font-mono text-xs text-muted-foreground">
                {activeSession
                  ? `SESSION ${activeSession.session_number} - 3D SOMATIC FIELD - ${fragmentConfig[activeType].label.toUpperCase()}`
                  : "CREATE A SESSION TO BEGIN"}
              </span>
              {environmentConfig && (
                <span className="rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 font-mono text-[9px] text-primary">
                  {environmentConfig.preset.toUpperCase()}
                </span>
              )}
            </div>
            {forensicSessionActive && (
              <span className="font-mono text-[10px] text-primary animate-pulse">FORENSIC RECORDING</span>
            )}
          </div>
          <div className="relative flex-1" style={{ background: "radial-gradient(ellipse at center, hsl(216 50% 14%), hsl(216 58% 8%))" }}>
            {activeSession && forensicSessionActive && (
              <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
                <motion.div
                  className="absolute left-[-4rem] top-1/2 h-44 w-44 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl"
                  animate={{ opacity: [0.14, 0.32, 0.14], scale: [0.94, 1.08, 0.94] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.div
                  className="absolute right-[-4rem] top-1/2 h-44 w-44 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl"
                  animate={{ opacity: [0.32, 0.14, 0.32], scale: [1.08, 0.94, 1.08] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                />
                <div className="absolute inset-x-0 top-3 flex justify-center">
                  <div className="rounded-full border border-primary/20 bg-background/50 px-3 py-1 font-mono text-[10px] text-primary backdrop-blur-sm">
                    BILATERAL GROUNDING ACTIVE
                  </div>
                </div>
              </div>
            )}

            {activeSession ? (
              <SomaticGrid3D
                fragments={sessionFragments}
                previewFragments={voicePreviewFragments}
                selectedFragment={selectedFragment}
                onSelectFragment={setSelectedFragment}
                onPlaceFragment={handlePlaceFragment}
                enabled={!!activeSession && forensicSessionActive}
                environmentPreset={environmentConfig?.preset}
                environmentAnchors={environmentConfig?.anchors}
                biometricRef={biometricRef}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground/40">
                <Layers className="h-12 w-12 mb-2" />
                <p className="font-mono text-xs">Create a session to begin capturing</p>
              </div>
            )}

            <AnimatePresence>
              {selected && selectedConfig && (
                <motion.div
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 14, scale: 0.98 }}
                  className="absolute right-4 top-4 z-20 w-[20rem] max-w-[calc(100%-2rem)]"
                >
                  <div className="rounded-2xl border border-primary/20 bg-background/80 p-4 shadow-2xl backdrop-blur-md">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-mono text-[9px] text-primary">SELECTED FRAGMENT</span>
                        <div className="mt-1 flex items-center gap-2">
                          <span className={`rounded-full border border-border/70 bg-secondary/40 px-2 py-0.5 font-mono text-[9px] ${selectedConfig.color}`}>
                            {selected.type.toUpperCase()}
                          </span>
                          <span className="truncate text-sm font-medium text-foreground">
                            {selected.label || `${selectedConfig.label} Fragment`}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedFragment(null)}
                        className="rounded-full border border-border/70 px-2 py-1 font-mono text-[9px] text-muted-foreground transition-colors hover:border-primary/30 hover:text-primary"
                      >
                        CLOSE
                      </button>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[10px] text-muted-foreground">
                      <div className="rounded-xl border border-border/60 bg-secondary/20 px-3 py-2">
                        <span className="block text-[8px] text-primary/80">COORDINATES</span>
                        <span className="mt-1 block text-foreground">
                          {selected.x.toFixed(1)}, {selected.y.toFixed(1)}, {selected.z.toFixed(0)}
                        </span>
                      </div>
                      <div className="rounded-xl border border-border/60 bg-secondary/20 px-3 py-2">
                        <span className="block text-[8px] text-primary/80">CONFIDENCE</span>
                        <span className="mt-1 block text-foreground">{selected.confidence.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => setSelectedFragment(null)}
                        className="flex-1 rounded-xl border border-border/70 bg-secondary/20 px-3 py-2 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary/30 hover:text-primary"
                      >
                        DESELECT
                      </button>
                      <button
                        onClick={() => void handleDelete(selected.id)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 font-mono text-[10px] text-destructive transition-colors hover:bg-destructive/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        DELETE FRAGMENT
                      </button>
                    </div>

                    <p className="mt-3 font-mono text-[9px] text-muted-foreground">
                      Quick action: press Delete or Backspace while this fragment is selected.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {activeSession && sessionFragments.length === 0 && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-muted-foreground/30">
                <p className="font-mono text-xs">Click in the 3D space to place a sensory fragment</p>
                <p className="font-mono text-[10px] mt-1">Rotate with mouse drag - Zoom with scroll - Record testimony to preview auto-mapped nodes</p>
              </div>
            )}

            {voicePreviewFragments.length > 0 && (
              <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex justify-center px-4">
                <div className="rounded-full border border-primary/20 bg-background/70 px-4 py-2 font-mono text-[10px] text-primary backdrop-blur-sm">
                  TESTIMONY PREVIEW ACTIVE - review the provisional nodes, then place accepted fragments on the grid
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

