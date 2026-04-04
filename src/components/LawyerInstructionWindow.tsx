import { Scale, Mic, MapPinned, Activity, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface LawyerInstructionWindowProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const steps = [
  {
    title: "Establish the environment",
    detail:
      "Open or create a case session first. The environment template renders the room shell and anchor objects so testimony is grounded in a believable spatial frame instead of an empty void.",
    icon: Scale,
  },
  {
    title: "Capture the testimony",
    detail:
      "Use the voice window to record or paste testimony. The transcript is parsed locally first so provisional sensory fragments appear immediately while backend refinement continues in the background.",
    icon: Mic,
  },
  {
    title: "Review the provisional map",
    detail:
      "Preview nodes appear inside the 3D scene before anything is sealed. The lawyer accepts only the fragments that match the testimony, then places them into the active session.",
    icon: MapPinned,
  },
  {
    title: "Use the heatmap floor",
    detail:
      "The glowing floor layer is the spatial density heatmap. Click the floor to place the currently selected sensory type. Left-right controls X, depth controls Z, and the system assigns a sensible default elevation for that fragment type.",
    icon: Activity,
  },
  {
    title: "Seal for analysis",
    detail:
      "Once the scene is correct, seal the session. The resulting fragments feed the audit log, Merkle chain, analysis modules, and certificate export pipeline.",
    icon: ShieldCheck,
  },
] as const;

export default function LawyerInstructionWindow({ open, onOpenChange }: LawyerInstructionWindowProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl border-border bg-card text-card-foreground">
        <DialogHeader>
          <DialogTitle className="font-mono text-sm tracking-[0.24em] text-primary">
            LAWYER ANALYSIS GUIDE
          </DialogTitle>
          <DialogDescription className="text-sm leading-6 text-muted-foreground">
            A quick guide to how testimony becomes visible evidence in the Somatic Ingestion window.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 md:grid-cols-2">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="rounded-xl border border-border bg-background/40 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">{step.title}</h3>
                </div>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{step.detail}</p>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-border bg-background/40 p-4">
          <div className="font-mono text-[11px] tracking-[0.24em] text-primary">WHAT IS ON THE SCREEN</div>
          <div className="mt-3 grid gap-2 text-sm text-muted-foreground md:grid-cols-3">
            <div className="rounded-lg border border-border bg-card px-3 py-2">
              <span className="font-medium text-foreground">Wireframe environment</span>
              <p className="mt-1">The monochrome room, vehicle, or street shell that provides spatial context.</p>
            </div>
            <div className="rounded-lg border border-border bg-card px-3 py-2">
              <span className="font-medium text-foreground">Heatmap floor</span>
              <p className="mt-1">A density layer showing where fragments cluster across the floor footprint.</p>
            </div>
            <div className="rounded-lg border border-border bg-card px-3 py-2">
              <span className="font-medium text-foreground">Preview and sealed nodes</span>
              <p className="mt-1">Preview nodes are temporary. Sealed nodes are persisted to the active case session.</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button onClick={() => onOpenChange(false)}>Close Guide</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}