import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GraduationCap, Heart, MapPinned, ShieldCheck, ChevronRight, CheckCircle, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useClient } from "@/contexts/ClientContext";

interface TrainingModuleProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTrainingComplete?: () => void;
}

const modules = [
  {
    id: "trauma-informed",
    title: "Module 1: Trauma-Informed Interviewing",
    subtitle: "TRAUMA INFORMED",
    icon: Heart,
    color: "text-pink-400",
    bgColor: "bg-pink-400/10 border-pink-400/20",
    instructions: [
      {
        heading: "Do NOT ask 'Why'",
        body: "The word 'Why' activates the prefrontal cortex and forces narrative construction. Trauma memory is stored somatically, not linguistically.",
      },
      {
        heading: "Ask 'Where'",
        body: "Guide the subject to locate the feeling in their body or in the space around them. 'Where did you feel it?' maps somatic data onto spatial coordinates.",
      },
      {
        heading: "Let the subject map the feeling, not the story",
        body: "The system captures non-linear sensory fragments. A coherent narrative is not required—consistency across sessions is what builds the Truth Field.",
      },
      {
        heading: "Use the Bilateral Grounding Anchor",
        body: "The pulsing visual on the ingestion screen mimics EMDR bilateral stimulation. Let it run during testimony capture to reduce cognitive load on the subject.",
      },
    ],
    quiz: "What should you ask instead of 'Why did it happen?'",
    quizAnswer: "Where did you feel it?",
  },
  {
    id: "scaffolding",
    title: "Module 2: Environment Scaffolding",
    subtitle: "SCAFFOLDING",
    icon: MapPinned,
    color: "text-primary",
    bgColor: "bg-primary/10 border-primary/20",
    instructions: [
      {
        heading: "Select the correct Environment Preset",
        body: "Small Room (4m×4m) for domestic settings, Vehicle (2m×3.5m) for transport-related incidents, Open Street (20m×20m) for outdoor events. The wireframe provides allocentric reference points.",
      },
      {
        heading: "Place Static Anchors first",
        body: "Before recording testimony, configure the environment with furniture, doors, windows. These become spatial reference points that ground the subject's sensory recall.",
      },
      {
        heading: "Use Incident Type metadata",
        body: "The scaffolding form captures Date, Location Category, and Incident Type. This metadata is auto-injected into the Epistemic Certificate to provide the forensic 'Where and When' context.",
      },
      {
        heading: "Actor Nodes vs Sensory Nodes",
        body: "Place Actor nodes for people involved. Sensory nodes (Sound, Smell, Haptic, Visual) capture environmental data. The system calculates proximity clustering (F2) between actors and sensory signals.",
      },
    ],
    quiz: "What do Static Anchors provide in the 3D environment?",
    quizAnswer: "Allocentric reference points for spatial recall",
  },
  {
    id: "session-sealing",
    title: "Module 3: Session Sealing & Biometrics",
    subtitle: "SESSION SEALING",
    icon: ShieldCheck,
    color: "text-emerald-400",
    bgColor: "bg-emerald-400/10 border-emerald-400/20",
    instructions: [
      {
        heading: "Start a Forensic Session",
        body: "Click 'Start Forensic Session' to begin biometric capture. The system tracks keystroke latency (F8) and touch duration (F9) as stress indicators.",
      },
      {
        heading: "Monitor F8/F9 in real-time",
        body: "The latency display shows cognitive load. High latency (>400ms) may indicate dissociation. The system auto-flags sessions where these metrics exceed baseline thresholds.",
      },
      {
        heading: "Seal the session with Attestation",
        body: "Once all fragments are placed, use the Attestation Seal. This generates a SHA-256 hash of the session data, creating an immutable Merkle chain entry.",
      },
      {
        heading: "Review before sealing",
        body: "Sealed sessions cannot be modified. The fragment positions, confidence values, and temporal anchors are cryptographically locked. Any post-seal edits create a new branch in the audit trail.",
      },
    ],
    quiz: "What happens to data after a session is sealed?",
    quizAnswer: "It is cryptographically locked in the Merkle chain",
  },
] as const;

export default function TrainingModule({ open, onOpenChange, onTrainingComplete }: TrainingModuleProps) {
  const { logAudit } = useClient();
  const [activeModule, setActiveModule] = useState(0);
  const [completedModules, setCompletedModules] = useState<Set<string>>(new Set());
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizPassed, setQuizPassed] = useState(false);

  const current = modules[activeModule];
  const allComplete = completedModules.size === modules.length;

  const handleCompleteModule = async () => {
    const newCompleted = new Set(completedModules);
    newCompleted.add(current.id);
    setCompletedModules(newCompleted);
    setShowQuiz(false);
    setQuizPassed(false);

    await logAudit("TRAINING_MODULE_COMPLETED", {
      module_id: current.id,
      module_title: current.title,
    });

    if (newCompleted.size === modules.length) {
      await logAudit("TRAINING_PROGRAMME_COMPLETED", {
        modules_completed: Array.from(newCompleted),
      });
      onTrainingComplete?.();
    } else if (activeModule < modules.length - 1) {
      setActiveModule(activeModule + 1);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto border-border bg-card text-card-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-mono text-sm tracking-[0.24em] text-primary">
            <GraduationCap className="h-5 w-5" />
            PRATYAKSHA-AI TRAINING PROGRAMME
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Complete all 3 modules to unlock the Evidence Export pipeline. The virtual assistant guides you through the Triple-Helix Protocol.
          </DialogDescription>
        </DialogHeader>

        {/* Module tabs */}
        <div className="flex gap-2 border-b border-border pb-3">
          {modules.map((mod, i) => {
            const Icon = mod.icon;
            const isComplete = completedModules.has(mod.id);
            return (
              <button
                key={mod.id}
                onClick={() => { setActiveModule(i); setShowQuiz(false); setQuizPassed(false); }}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-all ${
                  activeModule === i
                    ? `${mod.bgColor} font-medium`
                    : "border-border bg-secondary/20 text-muted-foreground hover:bg-secondary/40"
                }`}
              >
                {isComplete ? (
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Icon className={`h-3.5 w-3.5 ${activeModule === i ? mod.color : ""}`} />
                )}
                <span>{mod.subtitle}</span>
              </button>
            );
          })}
        </div>

        {/* Virtual Assistant Drone */}
        <div className="flex items-start gap-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <motion.div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-primary/40 bg-primary/10"
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          >
            <span className="text-lg">🤖</span>
          </motion.div>
          <div>
            <div className="font-mono text-[10px] text-primary mb-1">PRATYAKSHA-AI ASSISTANT</div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {activeModule === 0
                ? "Welcome to the Forensic Ingestion training. This module teaches trauma-informed interviewing—the foundation of reliable somatic evidence."
                : activeModule === 1
                ? "Good progress. This module covers how to set up the spatial environment so the subject can map their experience onto physical coordinates."
                : "Final module. You'll learn how to seal a session cryptographically and what the biometric telemetry means for evidence integrity."
              }
            </p>
          </div>
        </div>

        {/* Module content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-3"
          >
            <h3 className="text-base font-semibold">{current.title}</h3>

            <div className="grid gap-3 md:grid-cols-2">
              {current.instructions.map((instruction) => (
                <div key={instruction.heading} className="rounded-xl border border-border bg-background/40 p-4">
                  <h4 className="text-sm font-semibold text-foreground mb-2">{instruction.heading}</h4>
                  <p className="text-sm leading-6 text-muted-foreground">{instruction.body}</p>
                </div>
              ))}
            </div>

            {/* Quiz / completion */}
            {!completedModules.has(current.id) && (
              <div className="rounded-xl border border-border bg-secondary/20 p-4">
                {!showQuiz ? (
                  <Button onClick={() => setShowQuiz(true)} className="w-full">
                    <ChevronRight className="h-4 w-4 mr-2" />
                    Take Module Assessment
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <div className="font-mono text-[10px] text-primary">ASSESSMENT</div>
                    <p className="text-sm font-medium">{current.quiz}</p>
                    <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm text-muted-foreground">
                      <span className="font-mono text-[9px] text-primary">CORRECT ANSWER:</span>
                      <p className="mt-1 font-medium text-foreground">{current.quizAnswer}</p>
                    </div>
                    <Button
                      onClick={() => { setQuizPassed(true); void handleCompleteModule(); }}
                      className="w-full"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      I understand — Mark Complete
                    </Button>
                  </div>
                )}
              </div>
            )}

            {completedModules.has(current.id) && (
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-center">
                <CheckCircle className="h-6 w-6 text-emerald-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-emerald-400">Module Completed</p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Completion summary */}
        {allComplete && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-primary/30 bg-primary/10 p-4 text-center"
          >
            <GraduationCap className="h-8 w-8 text-primary mx-auto mb-2" />
            <p className="text-sm font-semibold text-primary">All Training Modules Complete</p>
            <p className="text-xs text-muted-foreground mt-1">
              The Evidence Export pipeline is now unlocked. Your completion has been logged in the audit trail.
            </p>
            <Button onClick={() => onOpenChange(false)} className="mt-3">
              Return to Dashboard
            </Button>
          </motion.div>
        )}

        <div className="flex justify-between items-center pt-2 border-t border-border">
          <span className="font-mono text-[10px] text-muted-foreground">
            {completedModules.size}/{modules.length} MODULES COMPLETE
          </span>
          <div className="flex gap-1">
            {modules.map((_, i) => (
              <div
                key={i}
                className={`h-2 w-8 rounded-full ${
                  completedModules.has(modules[i].id) ? "bg-emerald-400" : i === activeModule ? "bg-primary" : "bg-secondary"
                }`}
              />
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
