import type { EnvironmentAnchor } from "@/components/EnvironmentTemplate";

export type VoiceFragmentType = "sound" | "smell" | "haptic" | "visual" | "actor";

export interface VoiceExtractedFragment {
  type: VoiceFragmentType;
  label: string;
  spatialHint: string;
  x: number;
  y: number;
  z: number;
  confidence: number;
  temporalAnchor?: string;
  source?: "local" | "ai";
}

const fragmentKeywords: Record<VoiceFragmentType, string[]> = {
  sound: ["sound", "heard", "hearing", "shout", "scream", "bang", "knock", "voice", "cry", "noise", "footstep", "fan", "engine", "door slam"],
  smell: ["smell", "odor", "perfume", "smoke", "alcohol", "petrol", "gas", "scent", "burning", "sweat"],
  haptic: ["touch", "grab", "held", "pain", "pressure", "cold", "hot", "push", "pulled", "hand", "shake", "tight", "hurt"],
  visual: ["saw", "see", "look", "light", "dark", "window", "door", "table", "drawer", "fan", "bed", "wall", "shadow", "blood"],
  actor: ["he", "she", "they", "person", "man", "woman", "driver", "lawyer", "judge", "witness", "someone"],
};

const temporalAnchors = [
  "Baseline (Initial entry/Contact)",
  "Escalation (Increasing arousal)",
  "Peak Intensity (Core incident)",
  "Resolution (Scene clearing/Exit)",
] as const;

const spatialCueMap = [
  { pattern: /(left|to my left|left side)/, dx: -22, dy: 0, dz: 0, hint: "to the left" },
  { pattern: /(right|to my right|right side)/, dx: 22, dy: 0, dz: 0, hint: "to the right" },
  { pattern: /(front|ahead|in front|before me)/, dx: 0, dy: 0, dz: 20, hint: "in front" },
  { pattern: /(behind|back|at my back)/, dx: 0, dy: 0, dz: -20, hint: "behind" },
  { pattern: /(above|overhead|ceiling|top)/, dx: 0, dy: 18, dz: 0, hint: "above" },
  { pattern: /(below|floor|ground|under|beneath)/, dx: 0, dy: -20, dz: 0, hint: "near the floor" },
  { pattern: /(near|beside|next to|close to)/, dx: 8, dy: 0, dz: 8, hint: "nearby" },
  { pattern: /(corner)/, dx: 24, dy: 0, dz: 24, hint: "in the corner" },
];

const environmentCenters: Record<string, { x: number; y: number; z: number }> = {
  "small-room": { x: 50, y: 42, z: 48 },
  vehicle: { x: 50, y: 38, z: 52 },
  apartment: { x: 48, y: 42, z: 50 },
  street: { x: 50, y: 35, z: 52 },
  "open-ground": { x: 50, y: 34, z: 50 },
  "large-hall": { x: 50, y: 40, z: 50 },
};

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

function normalizeLabel(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function splitTranscript(transcript: string) {
  return transcript
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
    .slice(0, 12);
}

function inferTemporalAnchor(sentence: string, index: number, total: number) {
  const normalized = sentence.toLowerCase();
  if (/(before|entered|initially|first)/.test(normalized)) return temporalAnchors[0];
  if (/(during|while|then|started|increasing)/.test(normalized)) return temporalAnchors[1];
  if (/(peak|core|suddenly|intense|struggle)/.test(normalized)) return temporalAnchors[2];
  if (/(after|left|exit|ended|finally)/.test(normalized)) return temporalAnchors[3];

  const ratio = total <= 1 ? 0 : index / Math.max(total - 1, 1);
  if (ratio < 0.25) return temporalAnchors[0];
  if (ratio < 0.55) return temporalAnchors[1];
  if (ratio < 0.8) return temporalAnchors[2];
  return temporalAnchors[3];
}

function detectTypes(sentence: string): VoiceFragmentType[] {
  const normalized = sentence.toLowerCase();
  const matches = (Object.entries(fragmentKeywords) as [VoiceFragmentType, string[]][])
    .filter(([, keywords]) => keywords.some((keyword) => normalized.includes(keyword)))
    .map(([type]) => type);

  if (matches.length > 0) return matches.slice(0, 2);
  return ["visual"];
}

function sentenceKeywords(sentence: string, type: VoiceFragmentType) {
  const normalized = sentence.toLowerCase();
  return fragmentKeywords[type].filter((keyword) => normalized.includes(keyword));
}

function matchAnchor(sentence: string, anchors: EnvironmentAnchor[]) {
  const normalized = sentence.toLowerCase();
  return anchors.find((anchor) => normalized.includes(anchor.label.toLowerCase()));
}

function inferSpatial(sentence: string, anchors: EnvironmentAnchor[], environmentPreset?: string, offset = 0) {
  const anchor = matchAnchor(sentence, anchors);
  const base = anchor
    ? { x: anchor.x, y: anchor.y, z: anchor.z }
    : environmentCenters[environmentPreset || "small-room"] || environmentCenters["small-room"];

  let x = base.x + ((offset % 3) - 1) * 6;
  let y = base.y + (offset % 2 === 0 ? 4 : -4);
  let z = base.z + ((offset % 4) - 1.5) * 5;
  let spatialHint = anchor ? `near ${anchor.label}` : "within the mapped scene";

  spatialCueMap.forEach((cue) => {
    if (cue.pattern.test(sentence.toLowerCase())) {
      x += cue.dx;
      y += cue.dy;
      z += cue.dz;
      spatialHint = anchor ? `${cue.hint} near ${anchor.label}` : cue.hint;
    }
  });

  return {
    x: clamp(x),
    y: clamp(y, 8, 92),
    z: clamp(z),
    spatialHint,
  };
}

function buildLabel(sentence: string, type: VoiceFragmentType) {
  const keywords = sentenceKeywords(sentence, type);
  if (keywords[0]) {
    return `${keywords[0].replace(/\b\w/g, (char) => char.toUpperCase())} signal`;
  }

  const cleaned = sentence.replace(/["']/g, "").trim();
  const words = cleaned.split(/\s+/).slice(0, 5).join(" ");
  return words.length > 0 ? words : `${type} fragment`;
}

export function fingerprintVoiceFragment(fragment: Pick<VoiceExtractedFragment, "type" | "label" | "spatialHint">) {
  return `${fragment.type}:${normalizeLabel(fragment.label)}:${normalizeLabel(fragment.spatialHint)}`;
}

export function extractFragmentsLocally(
  transcript: string,
  environmentPreset?: string,
  environmentAnchors: EnvironmentAnchor[] = []
): { fragments: VoiceExtractedFragment[]; summary: string } {
  const sentences = splitTranscript(transcript);

  const extracted = sentences.flatMap((sentence, index) => {
    const types = detectTypes(sentence);

    return types.map((type, typeIndex) => {
      const keywordMatches = sentenceKeywords(sentence, type);
      const spatial = inferSpatial(sentence, environmentAnchors, environmentPreset, index + typeIndex);

      return {
        type,
        label: buildLabel(sentence, type),
        spatialHint: spatial.spatialHint,
        x: spatial.x,
        y: spatial.y,
        z: spatial.z,
        confidence: Math.min(0.94, 0.54 + keywordMatches.length * 0.08 + (environmentAnchors.length > 0 ? 0.04 : 0)),
        temporalAnchor: inferTemporalAnchor(sentence, index, sentences.length),
        source: "local" as const,
      };
    });
  });

  const deduped = Array.from(
    extracted.reduce((map, fragment) => {
      const key = fingerprintVoiceFragment(fragment);
      const existing = map.get(key);

      if (!existing || fragment.confidence > existing.confidence) {
        map.set(key, fragment);
      }

      return map;
    }, new Map<string, VoiceExtractedFragment>()).values()
  ).slice(0, 10);

  const fragments = deduped.length > 0
    ? deduped
    : [0, 1, 2].map((index) => ({
        type: (["visual", "sound", "haptic"] as VoiceFragmentType[])[index],
        label: `Recovered sensory cue ${index + 1}`,
        spatialHint: "within the mapped scene",
        x: clamp(35 + index * 15),
        y: clamp(40 + index * 6, 8, 92),
        z: clamp(44 + index * 10),
        confidence: 0.58,
        temporalAnchor: temporalAnchors[Math.min(index, temporalAnchors.length - 1)],
        source: "local" as const,
      }));

  const summary = `Local voice-to-somatic mapping found ${fragments.length} sensory cues${environmentPreset ? ` for the ${environmentPreset.replace(/-/g, " ")} scene` : ""}. Review the preview on the 3D field, accept what fits, and seal the placement.`;

  return { fragments, summary };
}

export function mergeVoiceFragments(primary: VoiceExtractedFragment[], secondary: VoiceExtractedFragment[]) {
  const merged = new Map<string, VoiceExtractedFragment>();

  [...primary, ...secondary].forEach((fragment) => {
    const key = fingerprintVoiceFragment(fragment);
    const existing = merged.get(key);

    if (!existing) {
      merged.set(key, fragment);
      return;
    }

    merged.set(key, {
      ...existing,
      ...fragment,
      confidence: Math.max(existing.confidence, fragment.confidence),
      temporalAnchor: fragment.temporalAnchor || existing.temporalAnchor,
      spatialHint: fragment.spatialHint || existing.spatialHint,
      source: fragment.source || existing.source,
    });
  });

  return Array.from(merged.values()).slice(0, 12);
}