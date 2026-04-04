import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, ChevronLeft, Shield, Fingerprint, Brain, Layers } from "lucide-react";

const steps = [
  {
    icon: Brain,
    title: "Welcome to Pratyaksha-Net",
    subtitle: "Your Memory, Your Space",
    body: "Documenting an experience is difficult. Often, the hardest part is trying to remember things in a straight line—first this happened, then that. Your brain doesn't work that way during stress, and that is okay. This space is designed to help you capture what you do remember, without the pressure of a \"story.\"",
  },
  {
    icon: Layers,
    title: "How to Use the 3D Ingestion Grid",
    subtitle: "No Timeline Required",
    body: "You don't have to start at the beginning. If you remember a smell or a sound first, start there.\n\nThink of the grid as the room or place where the incident occurred. Select a Sensory Icon (Sound, Smell, Cold/Heat, Touch), tap on the grid where that sensation felt the strongest, and use the Confidence Slider to show how \"sure\" your body feels about that spot.",
  },
  {
    icon: Shield,
    title: "The Bilateral Anchor",
    subtitle: "A Grounding Pulse",
    body: "You will see a soft, pulsing light in the background. This is a \"Grounding Pulse.\" It helps keep your mind calm while you navigate these memories.\n\nInconsistency is a biological signature of truth, not a mistake.",
  },
  {
    icon: Fingerprint,
    title: "Why This Protects You",
    subtitle: "Your Voice is the Key",
    body: "Once you \"Seal\" your session, the system creates a digital fingerprint of your memory. This proves that your account is yours and hasn't been changed by anyone else.\n\nBy doing this a few times, the system finds the \"Resonant Core\"—the parts of your memory that are unshakeable. This is what we use to support your case.",
  },
];

export default function OnboardingTour({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const current = steps[step];
  const Icon = current.icon;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
    >
      {/* Backdrop with bilateral pulse */}
      <div className="absolute inset-0 bg-background/80 backdrop-blur-xl" />
      
      {/* Bilateral anchor pulses */}
      <motion.div
        className="absolute left-[15%] top-1/2 h-32 w-32 rounded-full"
        style={{ background: "radial-gradient(circle, hsl(174 70% 50% / 0.15), transparent)" }}
        animate={{ scale: [1, 1.6, 1], opacity: [0.2, 0.5, 0.2] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute right-[15%] top-1/2 h-32 w-32 rounded-full"
        style={{ background: "radial-gradient(circle, hsl(174 70% 50% / 0.15), transparent)" }}
        animate={{ scale: [1, 1.6, 1], opacity: [0.2, 0.5, 0.2] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut", delay: 1 }}
      />

      {/* Card */}
      <motion.div
        key={step}
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 mx-4 max-w-lg rounded-2xl border border-primary/20 bg-card/90 backdrop-blur-md p-8 shadow-2xl"
        style={{ boxShadow: "0 0 80px hsl(174 70% 50% / 0.08)" }}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 border border-primary/20">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">{current.title}</h2>
            <p className="text-xs text-primary font-mono">{current.subtitle}</p>
          </div>
        </div>

        <div className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line mb-6">
          {current.body}
        </div>

        {/* Progress */}
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === step ? "w-6 bg-primary" : i < step ? "w-3 bg-primary/40" : "w-3 bg-muted"
                }`}
              />
            ))}
          </div>

          <div className="flex gap-2">
            {step > 0 && (
              <button
                onClick={() => setStep(step - 1)}
                className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-secondary/50 transition-colors"
              >
                <ChevronLeft className="h-3 w-3" /> Back
              </button>
            )}
            {step < steps.length - 1 ? (
              <button
                onClick={() => setStep(step + 1)}
                className="flex items-center gap-1 rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Next <ChevronRight className="h-3 w-3" />
              </button>
            ) : (
              <button
                onClick={onComplete}
                className="flex items-center gap-1 rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Begin <Shield className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
