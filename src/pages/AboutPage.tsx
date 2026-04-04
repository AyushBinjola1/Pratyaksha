import { motion } from "framer-motion";
import { Activity, Brain, FileCheck2, Fingerprint, Layers3, Mic, Orbit, ShieldCheck, Users2, Workflow } from "lucide-react";
import logo from "@/assets/logo.png";

const featureCards = [
  {
    icon: Mic,
    title: "Voice-to-Somatic Mapping",
    text: "A testimony can be recorded, transcribed, parsed for sensory cues, and turned into provisional nodes on a 3D scene that the lawyer or subject can immediately verify.",
  },
  {
    icon: Layers3,
    title: "Contextual 3D Environments",
    text: "Small rooms, vehicles, apartments, streets, open grounds, and halls are rendered as low-latency spatial prototypes so placement happens against a real allocentric context instead of a void.",
  },
  {
    icon: Users2,
    title: "Multi-Vault Case Folder",
    text: "Each matter can hold the primary subject, witness vaults, attached documents, session history, and case-level review context without mixing data across clients.",
  },
  {
    icon: Fingerprint,
    title: "Signal & Pattern Detection",
    text: "The system computes feature vectors, pattern hashes, overlap logic, and shadow-graph correlations to surface contradictions, corroboration, and possible serial signatures.",
  },
  {
    icon: ShieldCheck,
    title: "Tamper-Evident Audit Layer",
    text: "Session commits, Merkle-linked records, and audit trails preserve chain-of-custody signals so review can happen without exposing unnecessary raw testimony.",
  },
  {
    icon: FileCheck2,
    title: "Court-Ready Certificate",
    text: "The export pipeline distills the active vault into a modular report with executive findings, spatial topography, feature appendix, and integrity references.",
  },
];

const stack = [
  "React 18 + TypeScript for the application shell and evidence workflows",
  "Vite for fast iteration and lightweight runtime delivery",
  "Tailwind design tokens for the institutional interface system",
  "Three.js through react-three-fiber + drei for the 3D evidence field",
  "Framer Motion for controlled kinetic cues, progress states, and grounding feedback",
  "Web Workers for forensic scoring so heavy computation stays off the main UI thread",
  "Lovable Cloud for authentication, database persistence, backend functions, and audit storage",
];

const pipeline = [
  {
    title: "1. Intake & Scene Setup",
    text: "A lawyer creates or opens a client vault, starts a session, selects a scene preset, and places fixed anchors such as doors, windows, seats, drawers, fans, or landmarks. This creates a shared spatial reference frame.",
  },
  {
    title: "2. Testimony Capture",
    text: "The testimony recorder listens in-browser, keeps the transcript editable, and performs local-first extraction so the interface can propose fragments instantly instead of waiting on a slow round-trip.",
  },
  {
    title: "3. Rendering & Spatial Preview",
    text: "The 3D field renders walls, props, anchors, actors, and sensory nodes. Provisional testimony fragments appear as preview markers so the legal operator can see where the memory is being mapped before sealing it.",
  },
  {
    title: "4. Evidence Processing",
    text: "Fragments, sessions, commits, and audit events are persisted in the backend. Analytical routines compute feature stability, convergence, robustness, corroboration, and pattern hashes across the active vault.",
  },
  {
    title: "5. Integrity & Export",
    text: "The resulting case signal is sealed into a Merkle-linked history and can be transformed into the Epistemic Certificate for judicial review, investigation review, or internal case preparation.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-full bg-background px-4 py-6 md:px-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 md:p-8"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.16),transparent_42%),radial-gradient(circle_at_bottom_right,hsl(var(--accent)/0.1),transparent_36%)]" />
            <div className="relative z-10 flex flex-col gap-6">
              <div className="flex items-center gap-4">
                <img src={logo} alt="Pratyaksha-Net" className="h-14 w-14 rounded-2xl border border-border object-cover" />
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-primary">About Pratyaksha-Net</p>
                  <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
                    A forensic evidence workspace that maps testimony into spatial, verifiable memory structure.
                  </h1>
                </div>
              </div>

              <p className="max-w-3xl text-sm leading-7 text-muted-foreground md:text-base">
                Pratyaksha-Net is designed for legal, forensic, and institutional workflows where testimony is difficult to express as a clean linear narrative. Instead of forcing a witness or subject to tell a perfect chronology, the platform captures sensory fragments, allocates them in a contextual 3D environment, preserves each session in an integrity chain, and then translates the resulting signal into court-facing findings.
              </p>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-border bg-background/60 p-4">
                  <Workflow className="mb-3 h-5 w-5 text-primary" />
                  <h2 className="text-sm font-semibold text-foreground">Linear workflow, non-linear memory</h2>
                  <p className="mt-2 text-xs leading-6 text-muted-foreground">The app guides the operator from scene setup to ingestion, analysis, audit, and export while allowing the testimony itself to remain fragment-based.</p>
                </div>
                <div className="rounded-2xl border border-border bg-background/60 p-4">
                  <Orbit className="mb-3 h-5 w-5 text-primary" />
                  <h2 className="text-sm font-semibold text-foreground">3D contextual rendering</h2>
                  <p className="mt-2 text-xs leading-6 text-muted-foreground">The witness does not place memories into empty space; they place them into a room, vehicle, street, apartment, hall, or field with props and anchors.</p>
                </div>
                <div className="rounded-2xl border border-border bg-background/60 p-4">
                  <Activity className="mb-3 h-5 w-5 text-primary" />
                  <h2 className="text-sm font-semibold text-foreground">Court-facing output</h2>
                  <p className="mt-2 text-xs leading-6 text-muted-foreground">The final layer converts raw signal into an executive summary, technical appendix, and integrity references suitable for legal review.</p>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.aside
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="rounded-3xl border border-border bg-card p-6"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-primary">System overview</p>
            <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">
              <p>
                <span className="font-semibold text-foreground">Frontend rendering:</span> the live interface is built with React and TypeScript. The evidence field uses Three.js through react-three-fiber so anchors, actors, fragments, preview nodes, and contextual props can be rendered in a responsive 3D scene.
              </p>
              <p>
                <span className="font-semibold text-foreground">Realtime interaction:</span> testimony recording occurs inside the browser, transcripts remain editable, and extracted fragments can be previewed immediately before persistence. Motion states are used only where they aid orientation, focus, or grounding.
              </p>
              <p>
                <span className="font-semibold text-foreground">Backend flow:</span> Lovable Cloud stores vaults, sessions, fragments, witnesses, documents, commits, audit entries, and derived pattern hashes. Backend functions handle slower extraction and certificate logic while the UI stays responsive through local-first processing.
              </p>
              <p>
                <span className="font-semibold text-foreground">Evidence integrity:</span> the application keeps a Merkle-linked record of case evolution, records view and action traces, and scopes client data per appointed legal operator so one case does not bleed into another.
              </p>
            </div>
          </motion.aside>
        </section>

        <section className="rounded-3xl border border-border bg-card p-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-primary">Core feature set</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featureCards.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-2xl border border-border bg-background/50 p-4">
                <Icon className="h-5 w-5 text-primary" />
                <h2 className="mt-3 text-base font-semibold text-foreground">{title}</h2>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <article className="rounded-3xl border border-border bg-card p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-primary">How the full pipeline works</p>
            <div className="mt-5 space-y-4">
              {pipeline.map((step) => (
                <div key={step.title} className="rounded-2xl border border-border bg-background/50 p-4">
                  <h2 className="text-sm font-semibold text-foreground">{step.title}</h2>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">{step.text}</p>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-3xl border border-border bg-card p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-primary">Tech stack & processing model</p>
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border border-border bg-background/50 p-4">
                <Brain className="h-5 w-5 text-primary" />
                <h2 className="mt-3 text-sm font-semibold text-foreground">Why the system feels fast</h2>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  Slow operations are separated from the immediate interaction loop. Local-first parsing provides instant provisional mapping, heavy forensic computation runs in a worker, and backend refinement happens asynchronously so the main interface does not lock up during recording or review.
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-background/50 p-4">
                <ul className="space-y-2 text-sm leading-7 text-muted-foreground">
                  {stack.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span className="mt-2 h-1.5 w-1.5 rounded-full bg-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-border bg-background/50 p-4">
                <h2 className="text-sm font-semibold text-foreground">What “backend” means here</h2>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  Authentication, vault persistence, witness records, document metadata, analytical outputs, commits, and audit trails are maintained in Lovable Cloud. The frontend never needs a custom server to provide the legal workflow; instead, the platform combines secure storage, backend functions, and scoped data access behind the interface.
                </p>
              </div>
            </div>
          </article>
        </section>
      </div>
    </div>
  );
}