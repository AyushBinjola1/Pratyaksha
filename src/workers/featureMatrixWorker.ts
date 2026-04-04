/**
 * Web Worker for F1-F20 Feature Matrix and RCW calculations.
 * Offloads heavy Bayesian inference from the main thread.
 */

// We inline the computation logic here since workers can't import from src

interface Fragment {
  id: string;
  session_id: string;
  client_id: string;
  type: string;
  x: number;
  y: number;
  z: number;
  confidence: number;
  label: string | null;
  created_at: string;
}

interface Session {
  id: string;
  client_id: string;
  session_number: number;
  merkle_root: string | null;
  created_at: string;
}

interface Commit {
  id: string;
  client_id: string;
  session_id: string;
  hash: string;
  parent_hash: string | null;
  message: string | null;
  fragment_count: number;
  created_at: string;
}

interface AuditLog {
  id: string;
  user_id: string;
  client_id: string;
  action: string;
  merkle_hash: string;
  parent_hash: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

function clamp(v: number) { return Math.max(0, Math.min(1, v)); }
function status(v: number): "stable" | "warning" | "fragile" {
  return v >= 0.7 ? "stable" : v >= 0.4 ? "warning" : "fragile";
}

interface FeatureResult {
  id: string;
  name: string;
  category: string;
  value: number;
  status: string;
  detail: string;
}

// Spatial F1-F3
function f1(fragments: Fragment[], sessions: Session[]): FeatureResult {
  if (sessions.length < 2) return { id: "F1", name: "Coordinate Delta", category: "spatial", value: 0, status: "fragile", detail: "Need 2+ sessions" };
  const bySession = sessions.map(s => fragments.filter(f => f.session_id === s.id));
  let totalVariance = 0, comparisons = 0;
  for (let i = 1; i < bySession.length; i++) {
    for (const curr of bySession[i]) {
      const match = bySession[i - 1].find(p => p.type === curr.type && Math.abs(p.x - curr.x) < 10 && Math.abs(p.y - curr.y) < 10);
      if (match) { totalVariance += Math.sqrt(Math.pow(curr.x - match.x, 2) + Math.pow(curr.y - match.y, 2)); comparisons++; }
    }
  }
  const avgVar = comparisons > 0 ? totalVariance / comparisons : 50;
  const v = clamp(1 - avgVar / 50);
  return { id: "F1", name: "Coordinate Delta", category: "spatial", value: v, status: status(v), detail: `Avg variance: ${avgVar.toFixed(1)} units across ${comparisons} pairs` };
}

function f2(fragments: Fragment[]): FeatureResult {
  if (fragments.length < 2) return { id: "F2", name: "Proximity Clustering", category: "spatial", value: 0, status: "fragile", detail: "Need 2+ fragments" };
  let clustered = 0;
  for (let i = 0; i < fragments.length; i++) {
    for (let j = i + 1; j < fragments.length; j++) {
      if (Math.sqrt(Math.pow(fragments[i].x - fragments[j].x, 2) + Math.pow(fragments[i].y - fragments[j].y, 2)) < 15) clustered++;
    }
  }
  const pairs = (fragments.length * (fragments.length - 1)) / 2;
  const v = clamp(clustered / Math.max(pairs, 1));
  return { id: "F2", name: "Proximity Clustering", category: "spatial", value: v, status: status(v), detail: `${clustered}/${pairs} pairs within 15-unit radius` };
}

function f3(fragments: Fragment[]): FeatureResult {
  if (fragments.length < 3) return { id: "F3", name: "Allocentric Shift", category: "spatial", value: 0.5, status: "warning", detail: "Need 3+ fragments" };
  const cx = fragments.reduce((s, f) => s + f.x, 0) / fragments.length;
  const cy = fragments.reduce((s, f) => s + f.y, 0) / fragments.length;
  const deviations = fragments.map(f => Math.sqrt(Math.pow(f.x - cx, 2) + Math.pow(f.y - cy, 2)));
  const avgDev = deviations.reduce((s, d) => s + d, 0) / deviations.length;
  const v = clamp(avgDev / 40);
  return { id: "F3", name: "Allocentric Shift", category: "spatial", value: v, status: status(v), detail: `Avg deviation from centroid: ${avgDev.toFixed(1)}` };
}

// Temporal F4-F6
function f4(fragments: Fragment[], sessions: Session[]): FeatureResult {
  if (sessions.length < 2) return { id: "F4", name: "Sequence Stability", category: "temporal", value: 0, status: "fragile", detail: "Need 2+ sessions" };
  const bySession = sessions.map(s => fragments.filter(f => f.session_id === s.id).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()));
  let stableSequences = 0, totalSequences = 0;
  for (let i = 1; i < bySession.length; i++) {
    const prev = bySession[i - 1].map(f => f.type);
    const curr = bySession[i].map(f => f.type);
    const minLen = Math.min(prev.length, curr.length);
    for (let j = 0; j < minLen; j++) { totalSequences++; if (prev[j] === curr[j]) stableSequences++; }
  }
  const v = clamp(totalSequences > 0 ? stableSequences / totalSequences : 0);
  return { id: "F4", name: "Sequence Stability", category: "temporal", value: v, status: status(v), detail: `${stableSequences}/${totalSequences} sequence positions stable` };
}

function f5(fragments: Fragment[], sessions: Session[]): FeatureResult {
  if (fragments.length < 2) return { id: "F5", name: "Hippocampal Lag", category: "temporal", value: 0.5, status: "warning", detail: "Insufficient data" };
  const sorted = [...fragments].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  const coreTypes = sorted.filter(f => f.confidence > 0.7);
  const peripheralTypes = sorted.filter(f => f.confidence <= 0.7);
  if (coreTypes.length === 0 || peripheralTypes.length === 0) return { id: "F5", name: "Hippocampal Lag", category: "temporal", value: 0.5, status: "warning", detail: "Mixed confidence needed" };
  const coreAvg = coreTypes.reduce((s, f) => s + new Date(f.created_at).getTime(), 0) / coreTypes.length;
  const periphAvg = peripheralTypes.reduce((s, f) => s + new Date(f.created_at).getTime(), 0) / peripheralTypes.length;
  const lagMs = Math.abs(periphAvg - coreAvg);
  const v = clamp(lagMs / (1000 * 60 * 10));
  return { id: "F5", name: "Hippocampal Lag", category: "temporal", value: v, status: status(v), detail: `Lag: ${(lagMs / 1000).toFixed(0)}s between core and peripheral recall` };
}

function f6(fragments: Fragment[]): FeatureResult {
  const anchored = fragments.filter(f => f.label && (f.label.toLowerCase().includes("after") || f.label.toLowerCase().includes("before") || f.label.toLowerCase().includes("during")));
  const v = clamp(anchored.length / Math.max(fragments.length, 1));
  return { id: "F6", name: "Relative Anchor Count", category: "temporal", value: v, status: status(v), detail: `${anchored.length}/${fragments.length} fragments with temporal references` };
}

// Somatic F7-F9
function f7(fragments: Fragment[], sessions: Session[]): FeatureResult {
  const haptic = fragments.filter(f => f.type === "haptic");
  if (haptic.length < 2) return { id: "F7", name: "HRV Coherence", category: "somatic", value: 0.5, status: "warning", detail: "Insufficient haptic data" };
  const confidences = haptic.map(f => f.confidence);
  const mean = confidences.reduce((s, c) => s + c, 0) / confidences.length;
  const variance = confidences.reduce((s, c) => s + Math.pow(c - mean, 2), 0) / confidences.length;
  const v = clamp(1 - variance * 4);
  return { id: "F7", name: "HRV Coherence", category: "somatic", value: v, status: status(v), detail: `Haptic confidence variance: ${variance.toFixed(3)}` };
}

function f8(fragments: Fragment[]): FeatureResult {
  const actors = fragments.filter(f => f.type === "actor");
  if (actors.length === 0) return { id: "F8", name: "Cognitive Load", category: "somatic", value: 0.5, status: "warning", detail: "No actor nodes" };
  const avgConf = actors.reduce((s, f) => s + f.confidence, 0) / actors.length;
  const v = clamp(avgConf);
  return { id: "F8", name: "Cognitive Load", category: "somatic", value: v, status: status(v), detail: `Actor confidence avg: ${avgConf.toFixed(2)}` };
}

function f9(fragments: Fragment[]): FeatureResult {
  const sounds = fragments.filter(f => f.type === "sound");
  const haptics = fragments.filter(f => f.type === "haptic");
  if (sounds.length === 0 || haptics.length === 0) return { id: "F9", name: "Startle Reflex", category: "somatic", value: 0.5, status: "warning", detail: "Need sound + haptic data" };
  let correlated = 0;
  for (const s of sounds) {
    const nearby = haptics.find(h => Math.sqrt(Math.pow(s.x - h.x, 2) + Math.pow(s.y - h.y, 2)) < 20);
    if (nearby) correlated++;
  }
  const v = clamp(correlated / sounds.length);
  return { id: "F9", name: "Startle Reflex", category: "somatic", value: v, status: status(v), detail: `${correlated}/${sounds.length} sound-haptic co-locations` };
}

// Linguistic F10-F12
function f10(fragments: Fragment[]): FeatureResult {
  const types = new Set(fragments.map(f => f.type));
  const v = clamp(types.size / 5);
  return { id: "F10", name: "Sensory Density", category: "linguistic", value: v, status: status(v), detail: `${types.size}/5 sensory channels active` };
}

function f11(fragments: Fragment[], sessions: Session[]): FeatureResult {
  if (sessions.length < 2) return { id: "F11", name: "Actor Stability", category: "linguistic", value: 0, status: "fragile", detail: "Need 2+ sessions" };
  const actors = fragments.filter(f => f.type === "actor");
  if (actors.length < 2) return { id: "F11", name: "Actor Stability", category: "linguistic", value: 0, status: "fragile", detail: "Need 2+ actor nodes" };
  const bySession = sessions.map(s => actors.filter(a => a.session_id === s.id));
  let matches = 0, total = 0;
  for (let i = 1; i < bySession.length; i++) {
    for (const curr of bySession[i]) {
      total++;
      const match = bySession[i - 1].find(p => Math.abs(p.x - curr.x) < 10 && Math.abs(p.y - curr.y) < 10);
      if (match) matches++;
    }
  }
  const v = clamp(total > 0 ? matches / total : 0);
  return { id: "F11", name: "Actor Stability", category: "linguistic", value: v, status: status(v), detail: `${matches}/${total} actor positions stable` };
}

function f12(fragments: Fragment[]): FeatureResult {
  const labeled = fragments.filter(f => f.label && f.label.length > 3);
  const v = clamp(labeled.length / Math.max(fragments.length, 1));
  return { id: "F12", name: "Lexical Richness", category: "linguistic", value: v, status: status(v), detail: `${labeled.length}/${fragments.length} fragments with descriptive labels` };
}

// Systemic F13-F16
function f13(commits: Commit[]): FeatureResult {
  if (commits.length < 2) return { id: "F13", name: "Commit Entropy", category: "systemic", value: 0.5, status: "warning", detail: "Need 2+ commits" };
  const intervals = [];
  for (let i = 1; i < commits.length; i++) {
    intervals.push(new Date(commits[i].created_at).getTime() - new Date(commits[i - 1].created_at).getTime());
  }
  const mean = intervals.reduce((s, i) => s + i, 0) / intervals.length;
  const variance = intervals.reduce((s, i) => s + Math.pow(i - mean, 2), 0) / intervals.length;
  const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;
  const v = clamp(1 - cv);
  return { id: "F13", name: "Commit Entropy", category: "systemic", value: v, status: status(v), detail: `Commit interval CV: ${cv.toFixed(2)}` };
}

function f14(commits: Commit[]): FeatureResult {
  let chainValid = true;
  for (let i = 1; i < commits.length; i++) {
    if (commits[i].parent_hash !== commits[i - 1].hash) { chainValid = false; break; }
  }
  const v = chainValid ? 1 : 0;
  return { id: "F14", name: "Merkle Integrity", category: "systemic", value: v, status: status(v), detail: chainValid ? "Hash chain verified" : "Chain break detected" };
}

function f15(commits: Commit[], sessions: Session[]): FeatureResult {
  if (sessions.length === 0) return { id: "F15", name: "Branching Factor", category: "systemic", value: 0, status: "fragile", detail: "No sessions" };
  const v = clamp(commits.length / (sessions.length * 5));
  return { id: "F15", name: "Branching Factor", category: "systemic", value: v, status: status(v), detail: `${commits.length} commits across ${sessions.length} sessions` };
}

function f16(commits: Commit[]): FeatureResult {
  const totalFrags = commits.reduce((s, c) => s + (c.fragment_count || 0), 0);
  const v = clamp(totalFrags / 20);
  return { id: "F16", name: "Fragment Throughput", category: "systemic", value: v, status: status(v), detail: `${totalFrags} total fragments committed` };
}

// Relational F17-F20
function f17(fragments: Fragment[]): FeatureResult {
  const actors = fragments.filter(f => f.type === "actor");
  const sensory = fragments.filter(f => f.type !== "actor");
  if (actors.length === 0 || sensory.length === 0) return { id: "F17", name: "Relational Proximity", category: "relational", value: 0, status: "fragile", detail: "Need actor + sensory nodes" };
  let totalDist = 0;
  for (const a of actors) {
    const nearest = Math.min(...sensory.map(s => Math.sqrt(Math.pow(a.x - s.x, 2) + Math.pow(a.y - s.y, 2))));
    totalDist += nearest;
  }
  const avgDist = totalDist / actors.length;
  const v = clamp(1 - avgDist / 50);
  return { id: "F17", name: "Relational Proximity", category: "relational", value: v, status: status(v), detail: `Avg actor-sensory distance: ${avgDist.toFixed(1)} units` };
}

function f18(auditLogs: AuditLog[]): FeatureResult {
  const views = auditLogs.filter(a => a.action === "VIEW_TRUTH_FIELD");
  const v = clamp(views.length / 10);
  return { id: "F18", name: "Institutional Audit", category: "relational", value: v, status: status(v), detail: `${views.length} institutional access events` };
}

function f19(fragments: Fragment[], sessions: Session[]): FeatureResult {
  if (sessions.length < 2) return { id: "F19", name: "Consensus Vector", category: "relational", value: 0, status: "fragile", detail: "Need 2+ sessions" };
  const bySession = sessions.map(s => fragments.filter(f => f.session_id === s.id));
  let overlap = 0, total = 0;
  for (let i = 0; i < bySession.length; i++) {
    for (let j = i + 1; j < bySession.length; j++) {
      for (const a of bySession[i]) {
        total++;
        const match = bySession[j].find(b => b.type === a.type && Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2)) < 15);
        if (match) overlap++;
      }
    }
  }
  const v = clamp(total > 0 ? overlap / total : 0);
  return { id: "F19", name: "Consensus Vector", category: "relational", value: v, status: status(v), detail: `${overlap}/${total} cross-session spatial overlaps` };
}

function f20(rcwNodes: any[]): FeatureResult {
  if (rcwNodes.length === 0) return { id: "F20", name: "Resonance Stability", category: "relational", value: 0, status: "fragile", detail: "No RCW nodes" };
  const highRes = rcwNodes.filter(n => n.resonance >= 0.7);
  const v = clamp(highRes.length / Math.max(rcwNodes.length, 1));
  return { id: "F20", name: "Resonance Stability", category: "relational", value: v, status: status(v), detail: `${highRes.length}/${rcwNodes.length} high-resonance nodes` };
}

function computeFeatureMatrix(fragments: Fragment[], sessions: Session[], commits: Commit[], auditLogs: AuditLog[], rcwNodes: any[]) {
  const features = [
    f1(fragments, sessions), f2(fragments), f3(fragments),
    f4(fragments, sessions), f5(fragments, sessions), f6(fragments),
    f7(fragments, sessions), f8(fragments), f9(fragments),
    f10(fragments), f11(fragments, sessions), f12(fragments),
    f13(commits), f14(commits), f15(commits, sessions), f16(commits),
    f17(fragments), f18(auditLogs), f19(fragments, sessions), f20(rcwNodes),
  ];

  const stabilityIndex = features.reduce((s, f) => s + f.value, 0) / features.length;

  const categoryScores: Record<string, number> = {};
  const cats = ["spatial", "temporal", "somatic", "linguistic", "systemic", "relational"];
  for (const cat of cats) {
    const catFeatures = features.filter(f => f.category === cat);
    categoryScores[cat] = catFeatures.length > 0 ? catFeatures.reduce((s, f) => s + f.value, 0) / catFeatures.length : 0;
  }

  return { features, stabilityIndex, categoryScores };
}

// Worker message handler
self.onmessage = (e: MessageEvent) => {
  const { type, payload } = e.data;

  if (type === "computeFeatureMatrix") {
    const { fragments, sessions, commits, auditLogs, rcwNodes } = payload;
    const result = computeFeatureMatrix(fragments, sessions, commits, auditLogs, rcwNodes);
    self.postMessage({ type: "featureMatrixResult", payload: result });
  }

  if (type === "computeConsensus") {
    const { subjectFragments, witnessFragments } = payload;
    // Cross-witness consensus: spatial overlap between subject and each witness
    let overlap = 0, total = 0;
    for (const sf of subjectFragments) {
      total++;
      const match = witnessFragments.find((wf: Fragment) =>
        wf.type === sf.type && Math.sqrt(Math.pow(sf.x - wf.x, 2) + Math.pow(sf.y - wf.y, 2)) < 15
      );
      if (match) overlap++;
    }
    const score = total > 0 ? overlap / total : 0;
    self.postMessage({ type: "consensusResult", payload: { score, overlap, total } });
  }
};
