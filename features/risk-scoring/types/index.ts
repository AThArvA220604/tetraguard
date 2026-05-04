import type { ISO8601, RiskBand } from "@/types";

export interface ModelMetrics {
  name: string;
  version: string;
  trainedAt: ISO8601;
  precision: number;          // 0-1
  recall: number;
  f1: number;
  auc: number;
  falsePositiveRate: number;
  driftScore: number;         // 0-1 PSI-style drift since last training
  predictionsLast24h: number;
  avgLatencyMs: number;
}

export interface FeatureImportance {
  name: string;
  importance: number;         // normalized 0-1
  category: "Behavioral" | "Network" | "Geography" | "Velocity" | "Identity";
  description: string;
}

export interface ScoreDistributionBucket {
  band: RiskBand;
  range: [number, number];
  count: number;
  pctOfTotal: number;
}

export interface ConfusionMatrix {
  truePositives: number;
  falsePositives: number;
  trueNegatives: number;
  falseNegatives: number;
}

export interface RiskScoringOverview {
  metrics: ModelMetrics;
  featureImportance: FeatureImportance[];
  scoreDistribution: ScoreDistributionBucket[];
  confusionMatrix: ConfusionMatrix;
  performanceTrend: Array<{ date: ISO8601; precision: number; recall: number }>;
}
