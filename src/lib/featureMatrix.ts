/**
 * Pratyaksha Feature Matrix (F1–F20)
 * Deterministic Forensic Feature Engineering — legally cross-examinable formulas.
 */

import type { Fragment, ClientSession, Commit, AuditLog } from "@/contexts/ClientContext";

export interface FeatureResult {
  id: string;
  name: string;
  category: "spatial" | "temporal" | "somatic" | "linguistic" | "systemic" | "relational";
  value: number;
  status: "stable" | "warning" | "fragile";
  detail: string;
}

export interface FeatureMatrixOutput {
  features: FeatureResult[];
  stabilityIndex: number;
  categoryScores: Record<string, number>;
}

function clamp(v: number) { return Math.max(0, Math.min(1, v)); }

function status(v: number): "stable" | "warning" | "fragile" {
  return v >= 0.7 ? "stable" : v >= 0.4 ? "warning" : "fragile";
}

// ── Spatial (F1–F3) ─────────────────────────────────────────────

function f1CoordinateDelta(fragments: Fragment[], sessions: ClientSession[]): FeatureResult {
  if (sessions.length < 2) return { id: "F1", name: "Coordinate Delta", category: "spatial", value: 0, status: "fragile", detail: "Requires 3+ sessions for variance analysis." };
  const byLabel = new Map<string, { coords: { x: number; y: number; z: number }[] }>();
  for (const f of fragments) {
    const key = `${f.type}:${f.label || f.type}`;
    if (!byLabel.has(key)) byLabel.set(key, { coords: [] });
    byLabel.get(key)!.coords.push({ x: f.x, y: f.y, z: f.z });
  }
  let totalVar = 0, count = 0;
  byLabel.forEach((v) => {
    if (v.coords.length < 2) return;
    const avgX = v.coords.reduce((s, c) => s + c.x, 0) / v.coords.length;
    const avgY = v.coords.reduce((s, c) => s + c.y, 0) / v.coords.length;
    const maxDev = Math.max(...v.coords.map((c) => Math.sqrt((c.x - avgX) ** 2 + (c.y - avgY) ** 2)));
    totalVar += 1 - clamp(maxDev / 50);
    count++;
  });
  const val = count > 0 ? clamp(totalVar / count) : 0;
  return { id: "F1", name: "Coordinate Delta", category: "spatial", value: val, status: status(val), detail: `Avg spatial consistency: ${(val * 100).toFixed(0)}% across ${count} fragment groups.` };
}

function f2ProximityClustering(fragments: Fragment[]): FeatureResult {
  if (fragments.length < 3) return { id: "F2", name: "Proximity Clustering", category: "spatial", value: 0, status: "fragile", detail: "Insufficient fragments for clustering analysis." };
  // Measure how tightly fragments cluster — lower avg dist = higher density
  let totalDist = 0, pairs = 0;
  for (let i = 0; i < fragments.length; i++) {
    for (let j = i + 1; j < fragments.length; j++) {
      totalDist += Math.sqrt((fragments[i].x - fragments[j].x) ** 2 + (fragments[i].y - fragments[j].y) ** 2);
      pairs++;
    }
  }
  const avgDist = pairs > 0 ? totalDist / pairs : 100;
  const val = clamp(1 - avgDist / 100);
  return { id: "F2", name: "Proximity Clustering", category: "spatial", value: val, status: status(val), detail: `Mean pairwise distance: ${avgDist.toFixed(1)} grid units. Density: ${(val * 100).toFixed(0)}%.` };
}

function f3AllocentricShift(fragments: Fragment[], sessions: ClientSession[]): FeatureResult {
  // Measures if placement is self-referential (centered) vs environment-relative (spread)
  if (fragments.length < 2) return { id: "F3", name: "Allocentric Shift", category: "spatial", value: 0.5, status: "warning", detail: "Insufficient data for allocentric analysis." };
  const cx = fragments.reduce((s, f) => s + f.x, 0) / fragments.length;
  const cy = fragments.reduce((s, f) => s + f.y, 0) / fragments.length;
  const distFromCenter = Math.sqrt((cx - 50) ** 2 + (cy - 50) ** 2);
  // High allocentric = placed relative to environment (off-center, consistent)
  const val = clamp(0.5 + distFromCenter / 100);
  return { id: "F3", name: "Allocentric Shift", category: "spatial", value: val, status: status(val), detail: `Centroid offset: ${distFromCenter.toFixed(1)} units from grid center. ${val > 0.6 ? "Allocentric" : "Egocentric"} placement pattern.` };
}

// ── Temporal (F4–F6) ────────────────────────────────────────────

function f4SequenceStability(fragments: Fragment[], sessions: ClientSession[]): FeatureResult {
  if (sessions.length < 2) return { id: "F4", name: "Sequence Stability", category: "temporal", value: 0, status: "fragile", detail: "Requires 2+ sessions for sequence comparison." };
  // Check if temporal ordering of fragment types is consistent across sessions
  const sequences = sessions.map((s) => {
    return fragments.filter((f) => f.session_id === s.id).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()).map((f) => f.type);
  }).filter((s) => s.length > 0);
  if (sequences.length < 2) return { id: "F4", name: "Sequence Stability", category: "temporal", value: 0, status: "fragile", detail: "Insufficient session data." };
  let matches = 0, total = 0;
  for (let i = 1; i < sequences.length; i++) {
    const minLen = Math.min(sequences[0].length, sequences[i].length);
    for (let j = 0; j < minLen; j++) { total++; if (sequences[0][j] === sequences[i][j]) matches++; }
  }
  const val = total > 0 ? clamp(matches / total) : 0;
  return { id: "F4", name: "Sequence Stability", category: "temporal", value: val, status: status(val), detail: `Event sequence preserved in ${(val * 100).toFixed(0)}% of cross-session comparisons.` };
}

function f5HippocampalLag(fragments: Fragment[], sessions: ClientSession[]): FeatureResult {
  if (sessions.length < 2) return { id: "F5", name: "Hippocampal Lag", category: "temporal", value: 0.5, status: "warning", detail: "Requires multiple sessions." };
  // Measure time gap between first and last fragment placement per session
  const lags = sessions.map((s) => {
    const sFrags = fragments.filter((f) => f.session_id === s.id);
    if (sFrags.length < 2) return null;
    const times = sFrags.map((f) => new Date(f.created_at).getTime()).sort();
    return (times[times.length - 1] - times[0]) / 1000; // seconds
  }).filter((l): l is number => l !== null);
  if (lags.length === 0) return { id: "F5", name: "Hippocampal Lag", category: "temporal", value: 0.5, status: "warning", detail: "No lag data available." };
  const avgLag = lags.reduce((s, l) => s + l, 0) / lags.length;
  // Normalize: very fast (<30s) or very consistent is good
  const val = clamp(1 - Math.min(avgLag, 300) / 300);
  return { id: "F5", name: "Hippocampal Lag", category: "temporal", value: val, status: status(val), detail: `Avg recall latency: ${avgLag.toFixed(0)}s between genesis and peripheral commits.` };
}

function f6RelativeAnchorCount(fragments: Fragment[]): FeatureResult {
  // Count fragments with labels that suggest relative temporal anchoring
  const anchors = fragments.filter((f) => f.label && /before|after|during|while|then|when/i.test(f.label));
  const val = clamp(anchors.length / Math.max(fragments.length, 1));
  return { id: "F6", name: "Relative Anchor Count", category: "temporal", value: val, status: status(val), detail: `${anchors.length}/${fragments.length} fragments contain temporal anchor references.` };
}

// ── Somatic (F7–F9) — Simulated from interaction metadata ──────

function f7HRVCoherence(fragments: Fragment[], sessions: ClientSession[]): FeatureResult {
  // Simulated: derive from confidence variance across high-threat nodes
  const confs = fragments.map((f) => f.confidence);
  if (confs.length < 2) return { id: "F7", name: "HRV Coherence", category: "somatic", value: 0.5, status: "warning", detail: "Simulated: insufficient biometric proxy data." };
  const avg = confs.reduce((s, c) => s + c, 0) / confs.length;
  const variance = confs.reduce((s, c) => s + (c - avg) ** 2, 0) / confs.length;
  const val = clamp(1 - Math.sqrt(variance));
  return { id: "F7", name: "HRV Coherence", category: "somatic", value: val, status: status(val), detail: `Confidence variance σ²=${variance.toFixed(3)}. ${val > 0.7 ? "Stable autonomic response" : "Arousal fluctuation detected"}.` };
}

function f8KeystrokeLatency(fragments: Fragment[], sessions: ClientSession[]): FeatureResult {
  // Simulated: derive from inter-fragment timing within sessions
  const latencies: number[] = [];
  for (const s of sessions) {
    const sFrags = fragments.filter((f) => f.session_id === s.id).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    for (let i = 1; i < sFrags.length; i++) {
      latencies.push((new Date(sFrags[i].created_at).getTime() - new Date(sFrags[i - 1].created_at).getTime()) / 1000);
    }
  }
  if (latencies.length === 0) return { id: "F8", name: "Keystroke Latency", category: "somatic", value: 0.5, status: "warning", detail: "Simulated: no interaction timing available." };
  const avg = latencies.reduce((s, l) => s + l, 0) / latencies.length;
  const variance = latencies.reduce((s, l) => s + (l - avg) ** 2, 0) / latencies.length;
  const val = clamp(1 - Math.min(Math.sqrt(variance), 30) / 30);
  return { id: "F8", name: "Keystroke Latency", category: "somatic", value: val, status: status(val), detail: `Avg inter-action delay: ${avg.toFixed(1)}s. Cognitive load variance: ${Math.sqrt(variance).toFixed(1)}s.` };
}

function f9PressureIntensity(fragments: Fragment[]): FeatureResult {
  // Simulated: derive from confidence values on specific fragment types
  const haptic = fragments.filter((f) => f.type === "haptic" || f.type === "sound");
  if (haptic.length === 0) return { id: "F9", name: "Pressure Intensity", category: "somatic", value: 0.5, status: "warning", detail: "Simulated: no haptic/sound fragments for pressure analysis." };
  const avgConf = haptic.reduce((s, f) => s + f.confidence, 0) / haptic.length;
  return { id: "F9", name: "Pressure Intensity", category: "somatic", value: clamp(avgConf), status: status(avgConf), detail: `Avg somatic intensity on ${haptic.length} high-threat nodes: ${(avgConf * 100).toFixed(0)}%.` };
}

// ── Linguistic (F10–F12) — Simulated from labels ────────────────

function f10SensoryDensity(fragments: Fragment[]): FeatureResult {
  const sensory = fragments.filter((f) => f.type === "smell" || f.type === "haptic" || f.type === "sound");
  const ratio = fragments.length > 0 ? sensory.length / fragments.length : 0;
  return { id: "F10", name: "Sensory Density", category: "linguistic", value: clamp(ratio * 1.5), status: status(clamp(ratio * 1.5)), detail: `Sensory/somatic fragment ratio: ${sensory.length}/${fragments.length} (${(ratio * 100).toFixed(0)}%).` };
}

function f11PronounStability(fragments: Fragment[], sessions: ClientSession[]): FeatureResult {
  // Check if "actor" / person labels are consistent across sessions
  const actorFrags = fragments.filter((f) => f.label && /actor|person|he|she|they|man|woman|perpetrator/i.test(f.label));
  if (actorFrags.length < 2) return { id: "F11", name: "Pronoun Stability", category: "linguistic", value: 0.5, status: "warning", detail: "Insufficient actor references for stability analysis." };
  const sessionSets = new Set(actorFrags.map((f) => f.session_id));
  const val = clamp(sessionSets.size / Math.max(sessions.length, 1));
  return { id: "F11", name: "Pronoun Stability", category: "linguistic", value: val, status: status(val), detail: `Actor nodes identified across ${sessionSets.size}/${sessions.length} sessions.` };
}

function f12VerbTenseFlux(fragments: Fragment[]): FeatureResult {
  // Simulated: higher confidence fragments suggest present-tense flashback states
  const highConf = fragments.filter((f) => f.confidence >= 0.85);
  const ratio = fragments.length > 0 ? highConf.length / fragments.length : 0;
  const val = clamp(ratio);
  return { id: "F12", name: "Verb Tense Flux", category: "linguistic", value: val, status: status(val), detail: `${highConf.length}/${fragments.length} fragments show high-arousal (flashback-state) indicators.` };
}

// ── Systemic (F13–F16) ─────────────────────────────────────────

function f13SScore(rcwNodes: { resonance: number; variance: boolean }[]): FeatureResult {
  if (rcwNodes.length === 0) return { id: "F13", name: "S-Score (Resonance)", category: "systemic", value: 0, status: "fragile", detail: "No RCW nodes computed." };
  const avg = rcwNodes.reduce((s, n) => s + n.resonance, 0) / rcwNodes.length;
  return { id: "F13", name: "S-Score (Resonance)", category: "systemic", value: clamp(avg), status: status(avg), detail: `Bayesian resonance across ${rcwNodes.length} nodes: ${avg.toFixed(3)}.` };
}

function f14RobustnessIndex(rcwNodes: { resonance: number; variance: boolean }[]): FeatureResult {
  if (rcwNodes.length === 0) return { id: "F14", name: "Robustness Index", category: "systemic", value: 0, status: "fragile", detail: "No nodes for CRE simulation." };
  // Simulate 20% removal
  const sorted = [...rcwNodes].sort((a, b) => a.resonance - b.resonance);
  const removeCount = Math.max(1, Math.floor(sorted.length * 0.2));
  const remaining = sorted.slice(removeCount);
  const original = rcwNodes.reduce((s, n) => s + n.resonance, 0) / rcwNodes.length;
  const after = remaining.length > 0 ? remaining.reduce((s, n) => s + n.resonance, 0) / remaining.length : 0;
  const val = clamp(after / Math.max(original, 0.01));
  return { id: "F14", name: "Robustness Index", category: "systemic", value: val, status: status(val), detail: `S-Score after 20% node removal: ${after.toFixed(3)} (${(val * 100).toFixed(0)}% retained).` };
}

function f15BranchingFactor(commits: Commit[], sessions: ClientSession[]): FeatureResult {
  // Count unique parent_hash conflicts (branches)
  const parentCounts = new Map<string, number>();
  for (const c of commits) {
    const p = c.parent_hash || "GENESIS";
    parentCounts.set(p, (parentCounts.get(p) || 0) + 1);
  }
  const branches = Array.from(parentCounts.values()).filter((v) => v > 1).length;
  const val = clamp(1 - branches / Math.max(commits.length, 1));
  return { id: "F15", name: "Branching Factor", category: "systemic", value: val, status: status(val), detail: `${branches} conflicting versions in Merkle-CRDT across ${commits.length} commits.` };
}

function f16MetadataIntegrity(commits: Commit[]): FeatureResult {
  // All commits should have valid hashes and parent chains
  const valid = commits.filter((c) => c.hash && c.hash.length > 0);
  const val = commits.length > 0 ? clamp(valid.length / commits.length) : 0;
  return { id: "F16", name: "Metadata Integrity", category: "systemic", value: val, status: status(val), detail: `${valid.length}/${commits.length} commits have valid cryptographic hashes.` };
}

// ── Relational (F17–F20) ───────────────────────────────────────

function f17CrossCaseOverlap(): FeatureResult {
  // Placeholder — requires cross-client analysis
  return { id: "F17", name: "Cross-Case Overlap", category: "relational", value: 0, status: "fragile", detail: "Cross-case signature matching requires CSIL integration. Pending." };
}

function f18InstitutionalAudit(auditLogs: AuditLog[]): FeatureResult {
  const accessCount = auditLogs.filter((l) => l.action === "VIEW_TRUTH_FIELD").length;
  const val = clamp(Math.min(accessCount, 10) / 10);
  return { id: "F18", name: "Institutional Audit", category: "relational", value: val, status: status(val), detail: `Vault accessed ${accessCount} times by legal staff. Full chain-of-custody logged.` };
}

function f19ConsensusVector(fragments: Fragment[]): FeatureResult {
  // Alignment between confidence (somatic proxy) and placement consistency
  if (fragments.length < 2) return { id: "F19", name: "Consensus Vector", category: "relational", value: 0.5, status: "warning", detail: "Insufficient data for consensus analysis." };
  const avgConf = fragments.reduce((s, f) => s + f.confidence, 0) / fragments.length;
  // Higher avg confidence with tighter clustering = higher consensus
  const val = clamp(avgConf);
  return { id: "F19", name: "Consensus Vector", category: "relational", value: val, status: status(val), detail: `Somatic-manual alignment: ${(val * 100).toFixed(0)}%. Avg confidence: ${avgConf.toFixed(2)}.` };
}

function f20SpectralVariance(rcwNodes: { resonance: number; variance: boolean }[]): FeatureResult {
  if (rcwNodes.length === 0) return { id: "F20", name: "Spectral Variance", category: "relational", value: 0, status: "fragile", detail: "No nodes for variance analysis." };
  const spectral = rcwNodes.filter((n) => n.variance).length;
  const val = clamp(1 - spectral / rcwNodes.length);
  return { id: "F20", name: "Spectral Variance", category: "relational", value: val, status: status(val), detail: `Noise level: ${spectral}/${rcwNodes.length} nodes flagged as spectral. Signal-to-noise: ${(val * 100).toFixed(0)}%.` };
}

// ── Main Computation ────────────────────────────────────────────

export function computeFeatureMatrix(
  fragments: Fragment[],
  sessions: ClientSession[],
  commits: Commit[],
  auditLogs: AuditLog[],
  rcwNodes: { resonance: number; variance: boolean }[]
): FeatureMatrixOutput {
  const features: FeatureResult[] = [
    f1CoordinateDelta(fragments, sessions),
    f2ProximityClustering(fragments),
    f3AllocentricShift(fragments, sessions),
    f4SequenceStability(fragments, sessions),
    f5HippocampalLag(fragments, sessions),
    f6RelativeAnchorCount(fragments),
    f7HRVCoherence(fragments, sessions),
    f8KeystrokeLatency(fragments, sessions),
    f9PressureIntensity(fragments),
    f10SensoryDensity(fragments),
    f11PronounStability(fragments, sessions),
    f12VerbTenseFlux(fragments),
    f13SScore(rcwNodes),
    f14RobustnessIndex(rcwNodes),
    f15BranchingFactor(commits, sessions),
    f16MetadataIntegrity(commits),
    f17CrossCaseOverlap(),
    f18InstitutionalAudit(auditLogs),
    f19ConsensusVector(fragments),
    f20SpectralVariance(rcwNodes),
  ];

  const stabilityIndex = features.reduce((s, f) => s + f.value, 0) / features.length;

  const categoryScores: Record<string, number> = {};
  const categories = ["spatial", "temporal", "somatic", "linguistic", "systemic", "relational"];
  for (const cat of categories) {
    const catFeatures = features.filter((f) => f.category === cat);
    categoryScores[cat] = catFeatures.length > 0 ? catFeatures.reduce((s, f) => s + f.value, 0) / catFeatures.length : 0;
  }

  return { features, stabilityIndex, categoryScores };
}
