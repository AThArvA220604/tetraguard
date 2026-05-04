import { seedRandom } from "@/lib/mock";
import type { RiskScoringOverview } from "../types";

export function buildMockRiskOverview(): RiskScoringOverview {
  const rand = seedRandom(127);
  const now = Date.now();

  return {
    metrics: {
      name: "SentinelX Risk Engine",
      version: "v3.2",
      trainedAt: "2026-03-15T00:00:00.000Z",
      precision: 0.947,
      recall: 0.832,
      f1: 0.886,
      auc: 0.961,
      falsePositiveRate: 0.053,
      driftScore: 0.18,
      predictionsLast24h: 184_320,
      avgLatencyMs: 78,
    },
    featureImportance: [
      { name: "Velocity vs 90d baseline", importance: 0.92, category: "Behavioral",
        description: "How much faster transactions arrive vs the customer's recent average" },
      { name: "Counterparty network density", importance: 0.84, category: "Network",
        description: "Density of shared directors / addresses across counterparties" },
      { name: "Amount clustering near reporting threshold", importance: 0.79, category: "Behavioral",
        description: "Concentration of transactions in $9,000–$10,000 range" },
      { name: "First-time corridor", importance: 0.71, category: "Geography",
        description: "Whether the corridor is new for this customer/counterparty pair" },
      { name: "Counterparty incorporation age", importance: 0.66, category: "Identity",
        description: "How recently the counterparty entity was incorporated" },
      { name: "Off-hours timing", importance: 0.58, category: "Velocity",
        description: "Activity outside the customer's typical business hours" },
      { name: "Round-trip return rate", importance: 0.54, category: "Network",
        description: "Funds returning via multi-hop chain to a related party" },
      { name: "Jurisdiction risk score", importance: 0.49, category: "Geography",
        description: "FATF/EU/OFAC-derived risk weight of origin/destination" },
      { name: "PEP exposure", importance: 0.42, category: "Identity",
        description: "Whether customer or beneficial owner is a PEP" },
      { name: "Transaction frequency burst", importance: 0.37, category: "Velocity",
        description: "Standard deviations above customer's typical frequency" },
      { name: "Counterparty diversity", importance: 0.31, category: "Network",
        description: "Number of unique counterparties in the time window" },
      { name: "Channel mix shift", importance: 0.24, category: "Behavioral",
        description: "Recent change in channel preferences (wire/ACH/crypto)" },
    ],
    scoreDistribution: [
      { band: "low", range: [0, 24], count: 158_204, pctOfTotal: 85.84 },
      { band: "medium", range: [25, 49], count: 18_742, pctOfTotal: 10.17 },
      { band: "high", range: [50, 74], count: 5_412, pctOfTotal: 2.94 },
      { band: "critical", range: [75, 100], count: 1_962, pctOfTotal: 1.06 },
    ],
    confusionMatrix: {
      truePositives: 1_847,
      falsePositives: 103,
      trueNegatives: 182_132,
      falseNegatives: 238,
    },
    performanceTrend: Array.from({ length: 14 }).map((_, i) => ({
      date: new Date(now - (13 - i) * 86_400_000).toISOString(),
      precision: 0.91 + rand() * 0.06,
      recall: 0.79 + rand() * 0.08,
    })),
  };
}
