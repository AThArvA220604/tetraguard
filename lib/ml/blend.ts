import type { RuleHit } from "@/lib/aml/rule-engine";
import type { MlFeatureContribution } from "./types";

/**
 * Score blending: rule + ML → final risk score.
 *
 * We have two models running in parallel:
 *   - Rule engine: catches KNOWN-BAD patterns (structuring, sanctions, etc.)
 *     Deterministic, explainable, low recall on novel attacks.
 *   - ML model:    catches NOVEL patterns (behavioral outliers, unusual combos).
 *     Probabilistic, explainable via contributions, lower precision.
 *
 * The blending strategy: BOOSTED MAX.
 *
 *   final_score = max(rule_score, ml_score) + agreement_bonus
 *
 * where agreement_bonus = 8 if BOTH systems flagged (rule_score >= 25 AND
 * ml_score >= 50), 0 otherwise. Capped at 100.
 *
 * Why this works:
 *   1. Conservative on individual signals — we don't dilute a 60-point
 *      structuring hit by averaging it with a 10-point ML score.
 *   2. Rewards agreement — when both systems independently flag, we have
 *      higher confidence and the score reflects it.
 *   3. Simple to explain in audit. "Took the higher of the two; both agreed
 *      so we added the agreement bonus." Auditors can follow this.
 *
 * Compare to alternatives:
 *   - Weighted average: dilutes strong single-signal hits. Bad.
 *   - Plain max: misses the agreement signal that's most valuable in production.
 *   - ML-only: throws away the rule engine's regulatory traceability.
 *
 * Real production systems use stacked classifiers trained on historical SAR
 * outcomes. We don't have those labels in a portfolio simulation.
 */

export type CombinedStatus = "cleared" | "reviewing" | "flagged" | "blocked";

export interface CombinedScore {
  finalScore: number;          // 0-100
  status: CombinedStatus;
  ruleScore: number;
  mlScore: number | null;      // null when ML was unavailable
  agreementBonus: number;
  modelVersion: string | null; // null when ML was unavailable
  // Combined explanation: rule hits + top ML contributions, sorted by impact
  ruleHits: RuleHit[];
  mlContributions: MlFeatureContribution[];
  // Why we made this decision — for the audit log
  reasoning: string;
}

const AGREEMENT_BONUS = 8;
const RULE_AGREEMENT_THRESHOLD = 25;
const ML_AGREEMENT_THRESHOLD = 50;

export function blendScores(args: {
  ruleScore: number;
  ruleHits: RuleHit[];
  mlScore: number | null;
  mlContributions: MlFeatureContribution[];
  mlVersion: string | null;
}): CombinedScore {
  const { ruleScore, ruleHits, mlScore, mlContributions, mlVersion } = args;

  let finalScore: number;
  let agreementBonus = 0;
  let reasoning: string;

  if (mlScore === null) {
    // ML unavailable — rule-only score. The orchestrator should still flag
    // this as a degraded state so audit trails show ML wasn't consulted.
    finalScore = ruleScore;
    reasoning = `Rule engine score: ${ruleScore}. ML service unavailable — rule-only decision.`;
  } else {
    const baseScore = Math.max(ruleScore, mlScore);
    const bothAgreed = ruleScore >= RULE_AGREEMENT_THRESHOLD && mlScore >= ML_AGREEMENT_THRESHOLD;
    if (bothAgreed) {
      agreementBonus = AGREEMENT_BONUS;
      reasoning = `Both rule (${ruleScore}) and ML (${mlScore.toFixed(1)}) flagged this transaction. Agreement bonus: +${AGREEMENT_BONUS}.`;
    } else if (ruleScore >= mlScore) {
      reasoning = `Rule engine score (${ruleScore}) exceeds ML score (${mlScore.toFixed(1)}). Took rule score.`;
    } else {
      reasoning = `ML model flagged anomaly (${mlScore.toFixed(1)}) above rule score (${ruleScore}). Took ML score.`;
    }
    finalScore = Math.min(100, baseScore + agreementBonus);
  }

  // Round to int — risk scores in a UI shouldn't have decimals
  finalScore = Math.round(finalScore);

  const status: CombinedStatus =
    finalScore >= 80 ? "blocked" :
    finalScore >= 50 ? "flagged" :
    finalScore >= 25 ? "reviewing" :
                       "cleared";

  return {
    finalScore,
    status,
    ruleScore,
    mlScore,
    agreementBonus,
    modelVersion: mlVersion,
    ruleHits,
    mlContributions,
    reasoning,
  };
}
