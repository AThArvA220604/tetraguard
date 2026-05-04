import type { ISO8601, Severity, UUID } from "@/types";

/** Full insight (the dashboard panel uses a summary version of this) */
export interface SentinelInsight {
  id: UUID;
  severity: Severity;
  headline: string;
  description: string;
  confidence: number;            // 0-100
  modelVersion: string;
  typology: string;
  evidenceCount: number;
  affectedEntityCount: number;
  reasons: FeatureContribution[];
  relatedAlertIds: UUID[];
  relatedCaseIds: UUID[];
  createdAt: ISO8601;
}

export interface FeatureContribution {
  id: string;
  feature: string;
  value: string | number;
  weight: number;          // SHAP-style; positive pushes toward fraud, negative pulls away
  explanation: string;
}

export interface Counterfactual {
  id: string;
  description: string;
  ifChanged: string;        // human-readable counterfactual condition
  newScore: number;         // resulting score
  delta: number;            // newScore - currentScore
}

export interface SimilarCase {
  id: UUID;
  caseNumber: string;
  similarity: number;       // 0-100 cosine similarity-ish
  outcome: "true_positive" | "false_positive" | "pending";
  filed: boolean;
  summary: string;
}

export interface PredictionExplanation {
  id: UUID;
  insightId: UUID;
  predictionScore: number;
  baselineScore: number;       // what the model would predict for an "average" entity
  modelName: string;
  modelVersion: string;
  trainedAt: ISO8601;
  contributions: FeatureContribution[];
  counterfactuals: Counterfactual[];
  similarCases: SimilarCase[];
}

export type SentinelChatContextType = "case" | "alert" | "customer" | "transaction" | "dashboard";

export interface SentinelChatContext {
  type: SentinelChatContextType;
  id: string;
  summary?: string;
}
