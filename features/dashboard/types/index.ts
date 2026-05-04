import type { Severity } from "@/types";

export interface DashboardMetrics {
  openAlerts: number;
  openAlertsDelta: number;          // % vs previous period
  openAlertsTrend: number[];        // sparkline points
  criticalCases: number;
  criticalCasesDelta: number;
  pendingKyc: number;
  pendingKycDelta: number;
  sanctionsHits24h: number;
  sanctionsHitsDelta: number;
  avgResolutionHrs: number;
  avgResolutionDelta: number;       // negative = faster, which is GOOD
  customersMonitored: number;
}

export interface RiskMatrixCell {
  geography: string;
  typology: string;
  score: number;       // 0-100, intensity for heatmap
  alertCount: number;
}

export interface RiskMatrix {
  geographies: string[];
  typologies: string[];
  cells: RiskMatrixCell[];
}

export interface VolumePoint {
  ts: string;          // ISO timestamp
  total: number;
  flagged: number;
  blocked: number;
}

export type VolumeRange = "24h" | "7d" | "30d" | "90d";

export interface AiInsightSummary {
  id: string;
  severity: Severity;
  headline: string;
  confidence: number;
  evidenceCount: number;
  reasons: Array<{
    feature: string;
    explanation: string;
    weight: number;
  }>;
  createdAt: string;
}
