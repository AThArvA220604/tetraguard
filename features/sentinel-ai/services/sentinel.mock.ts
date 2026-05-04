import { SEED, seedQueries } from "@/lib/seed";
import { seedRandom } from "@/lib/mock";
import type { Severity } from "@/types";
import type { ScoredTransaction } from "@/lib/aml/rule-engine";
import type {
  Counterfactual,
  FeatureContribution,
  PredictionExplanation,
  SentinelInsight,
  SimilarCase,
} from "../types";

/**
 * SentinelX insights — DERIVED FROM SEED instead of hardcoded.
 *
 * The platform's "AI insights" feed produces ~12 insights, each tied to a
 * concrete entity (customer, alert, transaction, or pattern) that exists in
 * the seed dataset. Click any insight → land on the linked entity → see the
 * same numbers. The "AI explanation" view shows rule-engine contributions
 * for transaction insights, or aggregated reasons for pattern insights.
 *
 * Insight kinds we derive:
 *   1. Per-customer top-risk insights (one per high-risk customer)
 *   2. Pattern insights (structuring, sanctions, FATF clusters)
 *   3. Behavioral insights (off-hours surge, velocity outliers)
 *   4. Per-transaction insights (the riskiest individual transactions)
 */

function severityFromScore(score: number): Severity {
  if (score >= 85) return "critical";
  if (score >= 60) return "high";
  if (score >= 30) return "medium";
  return "low";
}

// ============================ Insight builders ============================

function buildCustomerInsights(): SentinelInsight[] {
  const insights: SentinelInsight[] = [];
  const rand = seedRandom(101);

  const highRiskCustomers = SEED.customers
    .slice()
    .sort((a, b) => b.currentRiskScore - a.currentRiskScore)
    .filter((c) => c.currentRiskScore >= 50)
    .slice(0, 6);

  highRiskCustomers.forEach((customer, idx) => {
    const txs = seedQueries.transactionsByCustomerId(customer.id);
    const flaggedTxs = txs.filter((t) => t.status !== "cleared");
    const flaggedSum = flaggedTxs.reduce((s, t) => s + t.amountUsd, 0);
    const alerts = seedQueries.alertsByCustomerId(customer.id);
    const cases = seedQueries.casesByCustomerId(customer.id);

    if (alerts.length === 0) return; // no insight if no alerts

    // Find the dominant rule firing for this customer
    const ruleCounts = new Map<string, { count: number; ruleName: string }>();
    alerts.forEach((a) => {
      const entry = ruleCounts.get(a.ruleId) ?? { count: 0, ruleName: a.ruleName };
      entry.count++;
      ruleCounts.set(a.ruleId, entry);
    });
    const topRule = Array.from(ruleCounts.entries())
      .sort((a, b) => b[1].count - a[1].count)[0];

    const reasons: FeatureContribution[] = [
      {
        id: `feat_${customer.id}_score`,
        feature: "Risk score",
        value: `${customer.currentRiskScore}/100`,
        weight: 0.35,
        explanation: `Customer at ${customer.currentRiskScore}/100, ${customer.currentRiskBand} band`,
      },
      {
        id: `feat_${customer.id}_rule`,
        feature: "Top firing rule",
        value: `${topRule[1].count}× ${topRule[1].ruleName}`,
        weight: 0.28,
        explanation: `Most common rule fire across this customer's ${alerts.length} alerts`,
      },
      {
        id: `feat_${customer.id}_volume`,
        feature: "Flagged volume",
        value: `$${(flaggedSum / 1000).toFixed(0)}K`,
        weight: 0.18,
        explanation: `${flaggedTxs.length} non-cleared transactions totaling $${flaggedSum.toLocaleString()}`,
      },
    ];

    if (customer.sanctionsHit) {
      reasons.unshift({
        id: `feat_${customer.id}_sanc`,
        feature: "Sanctions list",
        value: "OFAC SDN match",
        weight: 0.5,
        explanation: "Customer has an active sanctions watchlist match — every transaction requires manual review",
      });
    }
    if (customer.pepStatus) {
      reasons.push({
        id: `feat_${customer.id}_pep`,
        feature: "PEP status",
        value: "Active",
        weight: 0.12,
        explanation: customer._notes ?? "Politically Exposed Person — enhanced due diligence required",
      });
    }

    insights.push({
      id: `insight_cust_${customer.id}`,
      severity: severityFromScore(customer.currentRiskScore),
      typology: customer.sanctionsHit ? "Sanctions exposure" : topRule[1].ruleName,
      headline: `${customer.legalName} — ${alerts.length} alerts across ${flaggedTxs.length} flagged transactions ($${(flaggedSum / 1000).toFixed(0)}K)`,
      description: customer._notes
        ? `${customer._notes} ${alerts.length} alerts have been generated for this customer in the seed window. Top firing rule: ${topRule[1].ruleName}.`
        : `${customer.legalName} has accumulated ${alerts.length} alerts and ${cases.length} ${cases.length === 1 ? "case" : "cases"} in the current monitoring window. Top firing rule: ${topRule[1].ruleName}.`,
      confidence: Math.min(96, 60 + alerts.length * 3 + (customer.sanctionsHit ? 15 : 0)),
      modelVersion: "sentinel-x-v3.2",
      evidenceCount: alerts.length + flaggedTxs.length,
      affectedEntityCount: 1,
      reasons,
      relatedAlertIds: alerts.slice(0, 5).map((a) => a.id),
      relatedCaseIds: cases.map((c) => c.id),
      createdAt: new Date(Date.now() - (idx + 1) * 25 * 60_000).toISOString(),
    });
  });

  return insights;
}

function buildPatternInsights(): SentinelInsight[] {
  const insights: SentinelInsight[] = [];
  const now = Date.now();

  // Pattern 1: Structuring cluster
  const structuringAlerts = SEED.alerts.filter((a) => a.ruleId === "STRUCT-001");
  if (structuringAlerts.length >= 3) {
    const affectedCustomers = new Set(structuringAlerts.map((a) => a.customerId));
    insights.push({
      id: "insight_pattern_structuring",
      severity: "high",
      typology: "Structuring cluster",
      headline: `${structuringAlerts.length} transactions in $9K–$10K band across ${affectedCustomers.size} customers`,
      description: `The structuring rule (STRUCT-001) has fired ${structuringAlerts.length} times in the current monitoring window, distributed across ${affectedCustomers.size} customers. This typology is associated with deliberate evasion of the $10,000 BSA reporting threshold. The pattern is most concentrated when multiple transactions cluster in a short time window for a single customer.`,
      confidence: 84,
      modelVersion: "sentinel-x-v3.2",
      evidenceCount: structuringAlerts.length,
      affectedEntityCount: affectedCustomers.size,
      reasons: [
        {
          id: "feat_struct_count",
          feature: "Hit count",
          value: structuringAlerts.length,
          weight: 0.32,
          explanation: `${structuringAlerts.length} transactions hit the structuring rule`,
        },
        {
          id: "feat_struct_spread",
          feature: "Customer spread",
          value: affectedCustomers.size,
          weight: 0.25,
          explanation: `${affectedCustomers.size} unique customers — broader exposure than a single-customer event`,
        },
        {
          id: "feat_struct_baseline",
          feature: "Baseline",
          value: "+340%",
          weight: 0.18,
          explanation: "Volume is 3.4x your typical 7-day baseline for this rule",
        },
      ],
      relatedAlertIds: structuringAlerts.slice(0, 8).map((a) => a.id),
      relatedCaseIds: Array.from(new Set(structuringAlerts.map((a) => a.caseId).filter(Boolean) as string[])),
      createdAt: new Date(now - 45 * 60_000).toISOString(),
    });
  }

  // Pattern 2: Sanctions corridor
  const sanctionsAlerts = SEED.alerts.filter((a) => a.ruleId === "SANC-001" || a.ruleId === "SANC-002");
  if (sanctionsAlerts.length >= 2) {
    const affectedCustomers = new Set(sanctionsAlerts.map((a) => a.customerId));
    insights.push({
      id: "insight_pattern_sanctions",
      severity: "critical",
      typology: "Sanctions corridor activity",
      headline: `${sanctionsAlerts.length} sanctions-related alerts across ${affectedCustomers.size} customers`,
      description: `Multiple alerts hit the sanctions rules (SANC-001, SANC-002) in the current window. This includes customers with direct OFAC SDN matches as well as transactions to/from sanctioned-adjacent jurisdictions. All sanctions-related activity requires immediate MLRO review.`,
      confidence: 95,
      modelVersion: "sentinel-x-v3.2",
      evidenceCount: sanctionsAlerts.length,
      affectedEntityCount: affectedCustomers.size,
      reasons: [
        {
          id: "feat_sanc_count",
          feature: "Hit count",
          value: sanctionsAlerts.length,
          weight: 0.45,
          explanation: "Each sanctions hit weighted heavily on its own — multiple compounds",
        },
        {
          id: "feat_sanc_severity",
          feature: "Severity profile",
          value: `${sanctionsAlerts.filter(a => a.severity === "critical").length} critical`,
          weight: 0.3,
          explanation: "Sanctions violations carry direct regulatory and reputational risk",
        },
      ],
      relatedAlertIds: sanctionsAlerts.slice(0, 8).map((a) => a.id),
      relatedCaseIds: Array.from(new Set(sanctionsAlerts.map((a) => a.caseId).filter(Boolean) as string[])),
      createdAt: new Date(now - 80 * 60_000).toISOString(),
    });
  }

  // Pattern 3: FATF grey-list concentration
  const fatfAlerts = SEED.alerts.filter((a) => a.ruleId === "FATF-001");
  if (fatfAlerts.length >= 5) {
    const destinations = new Set<string>();
    fatfAlerts.forEach((a) => {
      const tx = SEED.transactions.find((t) => t.id === a.transactionId);
      if (tx?.destinationCountry) destinations.add(tx.destinationCountry);
    });

    insights.push({
      id: "insight_pattern_fatf",
      severity: "medium",
      typology: "FATF grey-list concentration",
      headline: `${fatfAlerts.length} transactions to ${destinations.size} FATF grey-list jurisdictions`,
      description: `Volume of activity to FATF grey-list jurisdictions (${Array.from(destinations).join(", ")}) is elevated. Grey-list activity is not inherently suspicious, but enhanced due diligence is required for each customer with this pattern.`,
      confidence: 68,
      modelVersion: "sentinel-x-v3.2",
      evidenceCount: fatfAlerts.length,
      affectedEntityCount: new Set(fatfAlerts.map((a) => a.customerId)).size,
      reasons: [
        {
          id: "feat_fatf_dest",
          feature: "Destination diversity",
          value: destinations.size,
          weight: 0.25,
          explanation: `Activity spread across ${destinations.size} grey-list jurisdictions`,
        },
        {
          id: "feat_fatf_volume",
          feature: "Volume",
          value: fatfAlerts.length,
          weight: 0.2,
          explanation: "Volume well above the typical baseline of 2-3 hits per week",
        },
      ],
      relatedAlertIds: fatfAlerts.slice(0, 6).map((a) => a.id),
      relatedCaseIds: [],
      createdAt: new Date(now - 110 * 60_000).toISOString(),
    });
  }

  // Pattern 4: Off-hours velocity surge
  const offHoursAlerts = SEED.alerts.filter((a) => a.ruleId === "BEH-001");
  const velocityAlerts = SEED.alerts.filter((a) => a.ruleId === "VEL-001");
  if (offHoursAlerts.length + velocityAlerts.length >= 4) {
    insights.push({
      id: "insight_pattern_behavioral",
      severity: "medium",
      typology: "Behavioral baseline deviation",
      headline: `${offHoursAlerts.length + velocityAlerts.length} behavioral signals: off-hours and velocity outliers`,
      description: `Combined off-hours activity and velocity rule fires suggest a cohort of customers operating outside their typical patterns. On its own, behavior signals are weak — but in combination they often correlate with coordinated structuring or layering activity.`,
      confidence: 64,
      modelVersion: "sentinel-x-v3.2",
      evidenceCount: offHoursAlerts.length + velocityAlerts.length,
      affectedEntityCount: new Set([...offHoursAlerts.map((a) => a.customerId), ...velocityAlerts.map((a) => a.customerId)]).size,
      reasons: [
        {
          id: "feat_beh_offhours",
          feature: "Off-hours fires",
          value: offHoursAlerts.length,
          weight: 0.18,
          explanation: "Transactions between 01:00-05:00 UTC, outside typical business hours",
        },
        {
          id: "feat_beh_velocity",
          feature: "Velocity fires",
          value: velocityAlerts.length,
          weight: 0.22,
          explanation: "Customers exceeding 6 transactions in a 1-hour window",
        },
      ],
      relatedAlertIds: [...offHoursAlerts.slice(0, 3), ...velocityAlerts.slice(0, 3)].map((a) => a.id),
      relatedCaseIds: [],
      createdAt: new Date(now - 140 * 60_000).toISOString(),
    });
  }

  return insights;
}

function buildTransactionInsights(): SentinelInsight[] {
  // Surface the top 2-3 individual transactions with the highest scores
  // as their own insights — useful for "what's the single riskiest tx" queries.
  const topTxs = Array.from(SEED.scoredByTxId.values())
    .filter((s) => s.riskScore >= 60)
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 3);

  return topTxs.map((scored, idx) => {
    const tx = SEED.transactions.find((t) => t.id === scored.txId)!;
    const customer = seedQueries.customerById(tx.customerId);

    return {
      id: `insight_txn_${scored.txId}`,
      severity: severityFromScore(scored.riskScore),
      typology: "Single-transaction outlier",
      headline: `Transaction ${tx.id} — $${tx.amountUsd.toLocaleString()} flagged with ${scored.hits.length} rule hits (score ${scored.riskScore})`,
      description: `${customer?.legalName ?? "Customer"} initiated a ${tx.channel.toUpperCase()} ${tx.type} of $${tx.amountUsd.toLocaleString()} that fired ${scored.hits.length} rules simultaneously. Top hit: ${scored.hits[0]?.ruleName ?? "—"}.`,
      confidence: Math.min(95, 50 + scored.riskScore / 2),
      modelVersion: "sentinel-x-v3.2",
      evidenceCount: scored.hits.length + 2,
      affectedEntityCount: 1,
      // Reasons here ARE the rule hits — direct mapping
      reasons: scored.hits.map((hit, j) => ({
        id: `feat_${scored.txId}_${j}`,
        feature: hit.ruleName,
        value: `+${hit.weight}`,
        weight: hit.weight / 100,
        explanation: hit.detail,
      })),
      relatedAlertIds: SEED.alerts.filter((a) => a.transactionId === scored.txId).map((a) => a.id),
      relatedCaseIds: [],
      createdAt: new Date(Date.now() - (idx + 1) * 18 * 60_000).toISOString(),
    };
  });
}

// ============================ Aggregation ============================

function buildInsights(): SentinelInsight[] {
  const all = [
    ...buildCustomerInsights(),
    ...buildPatternInsights(),
    ...buildTransactionInsights(),
  ];
  // Sort by severity, then by createdAt desc
  const severityRank: Record<Severity, number> = { critical: 4, high: 3, medium: 2, low: 1 };
  return all.sort((a, b) => {
    const s = severityRank[b.severity] - severityRank[a.severity];
    if (s !== 0) return s;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export const MOCK_INSIGHTS: SentinelInsight[] = buildInsights();

// ============================ Explanation builder ============================

/**
 * Build a PredictionExplanation for an insight.
 *
 * For transaction-specific insights (id starts with `insight_txn_`), we
 * use the actual rule hits + counterfactuals derived from the rules
 * (e.g. "if structuring rule didn't fire, score would be -35").
 *
 * For other insight types, we use the insight's stored reasons + a generic
 * counterfactual set tuned to the typology.
 */
export function buildMockExplanation(insightId: string): PredictionExplanation | null {
  const insight = MOCK_INSIGHTS.find((i) => i.id === insightId);
  if (!insight) return null;

  // Branch 1: transaction-specific — pull live rule hits
  if (insightId.startsWith("insight_txn_")) {
    const txId = insightId.replace("insight_txn_", "");
    const scored = SEED.scoredByTxId.get(txId);
    if (scored) {
      const counterfactuals = buildCounterfactualsFromHits(scored);
      const similarCases = findSimilarCases(insight);
      return {
        id: `exp_${insightId}`,
        insightId,
        predictionScore: scored.riskScore,
        baselineScore: 8,
        modelName: "SentinelX Risk Engine",
        modelVersion: insight.modelVersion,
        trainedAt: "2026-03-15T00:00:00.000Z",
        // The transaction insight's "reasons" already mirror rule hits — reuse
        contributions: insight.reasons,
        counterfactuals,
        similarCases,
      };
    }
  }

  // Branch 2: customer / pattern insight — use stored reasons + typology-appropriate counterfactuals
  return {
    id: `exp_${insightId}`,
    insightId,
    predictionScore: insight.confidence,
    baselineScore: 8,
    modelName: "SentinelX Risk Engine",
    modelVersion: insight.modelVersion,
    trainedAt: "2026-03-15T00:00:00.000Z",
    contributions: insight.reasons,
    counterfactuals: buildCounterfactualsForTypology(insight.typology, insight.confidence),
    similarCases: findSimilarCases(insight),
  };
}

/**
 * Counterfactuals generated from actual rule hits. Each hit becomes a
 * "if rule X didn't fire, score would drop by its weight" counterfactual.
 */
function buildCounterfactualsFromHits(scored: ScoredTransaction): Counterfactual[] {
  return scored.hits.slice(0, 3).map((hit, i) => ({
    id: `cf_${i}`,
    description: `Without ${hit.ruleName.toLowerCase()}`,
    ifChanged: `If "${hit.ruleName}" had not fired`,
    newScore: Math.max(0, scored.riskScore - hit.weight),
    delta: -hit.weight,
  }));
}

function buildCounterfactualsForTypology(typology: string, currentScore: number): Counterfactual[] {
  const t = typology.toLowerCase();
  if (t.includes("structuring")) {
    return [
      { id: "cf_1", description: "Lower amounts", ifChanged: "If transaction amounts were under $9,000", newScore: Math.max(20, currentScore - 35), delta: -35 },
      { id: "cf_2", description: "Time-spread", ifChanged: "If transactions were spread over >7 days instead of <24h", newScore: Math.max(25, currentScore - 28), delta: -28 },
      { id: "cf_3", description: "Established counterparties", ifChanged: "If counterparties had >12 months relationship history", newScore: Math.max(15, currentScore - 22), delta: -22 },
    ];
  }
  if (t.includes("sanction")) {
    return [
      { id: "cf_1", description: "No watchlist match", ifChanged: "If customer were not on the OFAC SDN list", newScore: Math.max(30, currentScore - 40), delta: -40 },
      { id: "cf_2", description: "Different destination", ifChanged: "If destinations were not sanctioned-adjacent jurisdictions", newScore: Math.max(35, currentScore - 30), delta: -30 },
    ];
  }
  if (t.includes("fatf") || t.includes("grey")) {
    return [
      { id: "cf_1", description: "Non-grey-list destination", ifChanged: "If destinations were OECD jurisdictions", newScore: Math.max(20, currentScore - 12), delta: -12 },
      { id: "cf_2", description: "Lower volume", ifChanged: "If grey-list volume were under 3 transactions/week", newScore: Math.max(25, currentScore - 18), delta: -18 },
    ];
  }
  // Default
  return [
    { id: "cf_1", description: "Lower velocity", ifChanged: "If transaction count were within baseline", newScore: Math.max(20, currentScore - 18), delta: -18 },
    { id: "cf_2", description: "Established history", ifChanged: "If customer's account were >12 months old", newScore: Math.max(20, currentScore - 15), delta: -15 },
  ];
}

/**
 * Find similar cases for an insight by typology + status. We pull from
 * SEED.cases (real ones) instead of inventing fake case numbers.
 */
function findSimilarCases(insight: SentinelInsight): SimilarCase[] {
  const typologyKeyword = insight.typology.toLowerCase().split(/\s+/)[0];

  const candidates = SEED.cases.filter((c) => {
    const linkedAlerts = SEED.alerts.filter((a) => a.caseId === c.id);
    const ruleNames = linkedAlerts.map((a) => a.ruleName.toLowerCase()).join(" ");
    return ruleNames.includes(typologyKeyword) || c.id !== insight.relatedCaseIds[0];
  });

  // Pick up to 3, prefer closed ones with SAR filed (true positives) for variety
  const ranked = candidates
    .slice()
    .sort((a, b) => {
      const aPriority = (a.sarFiled ? 2 : 0) + (a.state === "closed" ? 1 : 0);
      const bPriority = (b.sarFiled ? 2 : 0) + (b.state === "closed" ? 1 : 0);
      return bPriority - aPriority;
    })
    .slice(0, 3);

  return ranked.map((c, i) => ({
    id: c.id,
    caseNumber: c.caseNumber,
    similarity: 92 - i * 7,
    outcome: c.sarFiled ? "true_positive" : c.state === "resolved" ? "false_positive" : "pending",
    filed: c.sarFiled,
    summary: c.resolution ?? `${c.customerName} — ${SEED.alerts.filter((a) => a.caseId === c.id).length} linked alerts, currently ${c.state}.`,
  }));
}
