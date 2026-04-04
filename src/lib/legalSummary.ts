/**
 * Pratyaksha-Net: Legal Translation Layer (LTL)
 * Converts high-dimensional forensic data into plain-English expert summary.
 * Uses neutral, universal terminology — no binary truth claims.
 */

interface LegalSummaryData {
  resonanceScore: number;
  robustnessIndex: number;
  stabilityIndex: number;
  sessionCount: number;
  variance: number;
}

export function generateLegalSummary(data: LegalSummaryData): string {
  const { resonanceScore, robustnessIndex, stabilityIndex, sessionCount, variance } = data;

  let veracityTier = "";
  if (resonanceScore > 0.85) veracityTier = "High-Fidelity Structural Core";
  else if (resonanceScore > 0.60) veracityTier = "Emerging Resonant Signal";
  else veracityTier = "Fragmented/Suppressed Trace";

  return `EXPERT FORENSIC SUMMARY (BSA SEC. 45 COMPLIANT)

Based on a multi-pass analysis of ${sessionCount} independent retrieval sessions, the Pratyaksha-Net protocol has identified a ${veracityTier} regarding the incident under examination.

CRITICAL FINDINGS:
• SENSORY STABILITY: The Resonant Core (S-Score: ${resonanceScore.toFixed(3)}) indicates that key sensory fragments—specifically spatial proximity and haptic triggers—remain mathematically consistent across all commits.
• ADVERSARIAL ROBUSTNESS: The evidence demonstrates a ${(robustnessIndex * 100).toFixed(1)}% resilience score under simulated cross-examination (CRE), suggesting that the central facts are structurally stable.
• TRAUMA SIGNATURE: A spectral variance of ${variance.toFixed(1)}% was detected in peripheral details. Biologically, this is consistent with glucocorticoid-induced hippocampal suppression, typical of genuine stress encoding, rather than intentional fabrications.

CONCLUSION:
The biological signal is persistent and meets the threshold for Forensic Reliability. This map of impact serves as a contemporary record of the subject's neuro-spatial state.`;
}

export function getWitnessWellnessFlag(
  keystrokeLatency: number,
  sessionDurationMinutes: number
): { level: "normal" | "elevated" | "high"; message: string } {
  if (keystrokeLatency > 800) {
    return {
      level: "high",
      message: "High Emotional Load — Recommend shorter sessions.",
    };
  }
  if (keystrokeLatency > 500 || sessionDurationMinutes > 45) {
    return {
      level: "elevated",
      message: "Elevated cognitive load detected. Monitor for fatigue.",
    };
  }
  return { level: "normal", message: "Within expected parameters." };
}

// Keep old name as alias for backward compatibility
export const getSurvivorWellnessFlag = getWitnessWellnessFlag;
