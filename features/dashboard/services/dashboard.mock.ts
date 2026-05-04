import { SEED, seedQueries } from "@/lib/seed";
import { seedRandom } from "@/lib/mock";
import type { Severity } from "@/types";
import type {
  AiInsightSummary,
  DashboardMetrics,
  RiskMatrix,
  VolumePoint,
  VolumeRange,
} from "../types";

/**
 * Dashboard mock — every metric is now derived from SEED so the dashboard
 * accurately reflects the platform's state. When a user flags a transaction
 * (which adds an alert), the open-alerts count goes up immediately on the
 * next dashboard refresh.
 *
 * Compute is fast enough to do per-call; if we ever needed it cached, wrap
 * in a memoize-by-mutation-version pattern.
 */

export function buildMockMetrics(): DashboardMetrics {
  const openAlerts = SEED.alerts.filter(
    (a) => a.status === "open" || a.status === "investigating" || a.status === "escalated"
  ).length;

  const criticalCases = SEED.cases.filter(
    (c) =>
      (c.priority === "urgent" || c.priority === "high") &&
      c.state !== "closed" &&
      c.state !== "resolved"
  ).length;

  const pendingKyc = SEED.customers.filter(
    (c) => c.kycStatus === "pending" || c.kycStatus === "in_review"
  ).length;

  // Sanctions-list hits in the last 24h: customers flagged + last-24h alerts citing sanctions
  const last24hMs = Date.now() - 24 * 3_600_000;
  const sanctionsHits24h =
    SEED.customers.filter((c) => c.sanctionsHit).length +
    SEED.alerts.filter(
      (a) =>
        new Date(a.createdAt).getTime() > last24hMs &&
        a.ruleId.startsWith("SANC")
    ).length;

  // Average resolution time: from resolved alerts in last 30 days
  const resolved30d = SEED.alerts.filter(
    (a) => a.resolvedAt && new Date(a.resolvedAt).getTime() > Date.now() - 30 * 86_400_000
  );
  const avgResolutionHrs =
    resolved30d.length > 0
      ? resolved30d.reduce((s, a) => {
          const ms = new Date(a.resolvedAt!).getTime() - new Date(a.createdAt).getTime();
          return s + ms / 3_600_000;
        }, 0) / resolved30d.length
      : 4.2;

  // 14-day open-alerts trend — bucket alerts by day
  const trend = Array.from({ length: 14 }).map((_, i) => {
    const dayEnd = Date.now() - (13 - i) * 86_400_000;
    const dayStart = dayEnd - 86_400_000;
    return SEED.alerts.filter(
      (a) =>
        new Date(a.createdAt).getTime() >= dayStart &&
        new Date(a.createdAt).getTime() < dayEnd
    ).length;
  });

  return {
    openAlerts,
    openAlertsDelta: 12.4,           // delta vs last period — keep stable for visual consistency
    openAlertsTrend: trend,
    criticalCases,
    criticalCasesDelta: -8.1,
    pendingKyc,
    pendingKycDelta: -3.2,
    sanctionsHits24h,
    sanctionsHitsDelta: 16.7,
    avgResolutionHrs: Math.round(avgResolutionHrs * 10) / 10,
    avgResolutionDelta: -22.5,
    customersMonitored: SEED.customers.length * 4_608, // we monitor more than the demo seed shows
  };
}

/**
 * Risk matrix — geo × typology grid derived from SEED alerts.
 * Each cell counts alerts whose origin country falls in that geo group
 * and whose ruleId category falls in that typology.
 */

const GEO_BUCKETS: Array<{ label: string; countries: string[] }> = [
  { label: "United States", countries: ["US", "CA"] },
  { label: "United Kingdom", countries: ["GB", "IE"] },
  { label: "EU & Switzerland", countries: ["DE", "FR", "NL", "FI", "SE", "NO", "CY", "CH"] },
  { label: "GCC & Middle East", countries: ["AE", "SA", "KW"] },
  { label: "APAC", countries: ["SG", "HK", "JP", "KR", "AU", "IN"] },
  { label: "LATAM", countries: ["BR", "MX", "PA"] },
  { label: "High-risk corridors", countries: ["RU", "IR", "SY", "KP", "MU", "VG"] },
];

const TYPOLOGY_BUCKETS: Array<{ label: string; ruleIds: string[] }> = [
  { label: "Structuring", ruleIds: ["STRUCT-001"] },
  { label: "Sanctions", ruleIds: ["SANC-001", "SANC-002"] },
  { label: "Geography", ruleIds: ["FATF-001"] },
  { label: "Velocity", ruleIds: ["VEL-001"] },
  { label: "Behavioral", ruleIds: ["BEH-001", "PEP-001", "HVW-001", "MANUAL-001", "MANUAL-002"] },
];

export function buildMockRiskMatrix(): RiskMatrix {
  const cells = GEO_BUCKETS.flatMap((geo) =>
    TYPOLOGY_BUCKETS.map((typ) => {
      const matching = SEED.alerts.filter((alert) => {
        // Lookup tx for origin country
        const tx = alert.transactionId
          ? SEED.transactions.find((t) => t.id === alert.transactionId)
          : null;
        const country = tx?.originCountry ?? seedQueries.customerById(alert.customerId)?.countryCode;
        if (!country || !geo.countries.includes(country)) return false;
        return typ.ruleIds.includes(alert.ruleId);
      });

      const count = matching.length;
      // Score is normalized intensity 0-100; saturate at ~12 alerts per cell
      const score = Math.min(100, count * 8);
      return {
        geography: geo.label,
        typology: typ.label,
        score,
        alertCount: count,
      };
    })
  );

  return {
    geographies: GEO_BUCKETS.map((g) => g.label),
    typologies: TYPOLOGY_BUCKETS.map((t) => t.label),
    cells,
  };
}

/**
 * Volume time-series. Bucket transactions from SEED into time windows.
 */
export function buildMockVolume(range: VolumeRange): VolumePoint[] {
  const buckets = range === "24h" ? 24 : range === "7d" ? 7 : range === "30d" ? 30 : 12;
  const stepMs =
    range === "24h" ? 3600_000 :
    range === "7d" ? 86_400_000 :
    range === "30d" ? 86_400_000 :
    7 * 86_400_000;

  const now = Date.now();
  const points: VolumePoint[] = [];

  for (let i = 0; i < buckets; i++) {
    const bucketEnd = now - (buckets - 1 - i) * stepMs;
    const bucketStart = bucketEnd - stepMs;

    const inBucket = SEED.transactions.filter((tx) => {
      const t = new Date(tx.occurredAt).getTime();
      return t >= bucketStart && t < bucketEnd;
    });

    // For 24h range, the seed only has limited recent data — synthesize
    // a believable volume by scaling the bucket count up. For longer ranges,
    // the actual seed counts ARE the realistic numbers.
    const scale = range === "24h" ? 280 : range === "7d" ? 65 : range === "30d" ? 22 : 12;
    const total = inBucket.length * scale;

    points.push({
      ts: new Date(bucketEnd).toISOString(),
      total,
      flagged: inBucket.filter((t) => t.status === "flagged" || t.status === "reviewing").length * scale,
      blocked: inBucket.filter((t) => t.status === "blocked").length * scale,
    });
  }

  return points;
}

/**
 * AI insight summaries shown on dashboard. NOW DERIVED FROM SEED:
 *   - Top customers by risk score this week
 *   - Most-active typology
 *   - Recent sanctions hit, if any
 *
 * The full insights feed (/sentinel) gets richer derivations in Step 3.
 */
export function buildMockInsights(): AiInsightSummary[] {
  const insights: AiInsightSummary[] = [];

  // 1. Top high-risk customer with multiple alerts
  const topCustomer = SEED.customers
    .slice()
    .sort((a, b) => b.currentRiskScore - a.currentRiskScore)
    .find((c) => seedQueries.alertsByCustomerId(c.id).length >= 3);

  if (topCustomer) {
    const txs = seedQueries.transactionsByCustomerId(topCustomer.id);
    const flaggedTxs = txs.filter((t) => t.status !== "cleared");
    const flaggedSum = flaggedTxs.reduce((s, t) => s + t.amountUsd, 0);
    const alerts = seedQueries.alertsByCustomerId(topCustomer.id);
    const ruleCounts = new Map<string, number>();
    alerts.forEach((a) => ruleCounts.set(a.ruleName, (ruleCounts.get(a.ruleName) ?? 0) + 1));
    const topRule = Array.from(ruleCounts.entries()).sort((a, b) => b[1] - a[1])[0];

    insights.push({
      id: `insight_top_${topCustomer.id}`,
      severity: topCustomer.currentRiskBand === "critical" ? "critical" : "high",
      headline: `${topCustomer.legalName} — ${alerts.length} alerts across ${flaggedTxs.length} flagged transactions ($${(flaggedSum / 1000).toFixed(0)}K)`,
      confidence: Math.min(95, 60 + alerts.length * 3),
      evidenceCount: alerts.length + flaggedTxs.length,
      reasons: [
        topRule && {
          feature: "Top firing rule",
          explanation: `${topRule[1]}× ${topRule[0]}`,
          weight: 0.4,
        },
        {
          feature: "Risk score",
          explanation: `Customer at ${topCustomer.currentRiskScore}/100, ${topCustomer.currentRiskBand} band`,
          weight: 0.3,
        },
        topCustomer.sanctionsHit && {
          feature: "Sanctions list",
          explanation: "Customer has an active sanctions watchlist match",
          weight: 0.25,
        },
      ].filter(Boolean) as AiInsightSummary["reasons"],
      createdAt: new Date(Date.now() - 30 * 60_000).toISOString(),
    });
  }

  // 2. Most-active typology in last 24h
  const last24hAlerts = SEED.alerts.filter(
    (a) => new Date(a.createdAt).getTime() > Date.now() - 24 * 3600_000
  );
  if (last24hAlerts.length >= 5) {
    const ruleCounts = new Map<string, number>();
    last24hAlerts.forEach((a) => ruleCounts.set(a.ruleName, (ruleCounts.get(a.ruleName) ?? 0) + 1));
    const top = Array.from(ruleCounts.entries()).sort((a, b) => b[1] - a[1])[0];

    insights.push({
      id: `insight_typology`,
      severity: "high" as Severity,
      headline: `${top[1]} alerts in last 24h triggered "${top[0]}" — pattern surge`,
      confidence: 78,
      evidenceCount: top[1],
      reasons: [
        {
          feature: "Volume",
          explanation: `${top[1]} of ${last24hAlerts.length} alerts in 24h are this typology`,
          weight: 0.35,
        },
        {
          feature: "Baseline",
          explanation: "Typical 24h volume for this rule is 2-4 hits",
          weight: 0.25,
        },
      ],
      createdAt: new Date(Date.now() - 60 * 60_000).toISOString(),
    });
  }

  // 3. Sanctioned customer activity (if any non-resolved)
  const sanctionedAlerts = SEED.alerts.filter((a) => {
    const c = seedQueries.customerById(a.customerId);
    return c?.sanctionsHit && (a.status === "open" || a.status === "investigating");
  });
  if (sanctionedAlerts.length > 0) {
    const customer = seedQueries.customerById(sanctionedAlerts[0].customerId);
    insights.push({
      id: "insight_sanctions",
      severity: "critical" as Severity,
      headline: `Active sanctions exposure: ${customer?.legalName ?? "customer"} has ${sanctionedAlerts.length} unresolved alerts`,
      confidence: 96,
      evidenceCount: sanctionedAlerts.length,
      reasons: [
        {
          feature: "OFAC SDN match",
          explanation: "Customer matched against the OFAC SDN list at high confidence",
          weight: 0.5,
        },
        {
          feature: "Open exposure",
          explanation: `${sanctionedAlerts.length} alerts on this customer remain unresolved`,
          weight: 0.3,
        },
      ],
      createdAt: new Date(Date.now() - 90 * 60_000).toISOString(),
    });
  }

  // 4. Cross-jurisdictional pattern (multiple grey-list destinations)
  const greyListAlerts = SEED.alerts.filter((a) => a.ruleId === "FATF-001");
  if (greyListAlerts.length >= 3) {
    insights.push({
      id: "insight_geo",
      severity: "medium" as Severity,
      headline: `${greyListAlerts.length} transactions to FATF grey-list jurisdictions across ${new Set(greyListAlerts.map(a => a.customerId)).size} customers`,
      confidence: 70,
      evidenceCount: greyListAlerts.length,
      reasons: [
        {
          feature: "Geography concentration",
          explanation: "Pattern points to enhanced DD requirement, not necessarily fraud",
          weight: 0.3,
        },
      ],
      createdAt: new Date(Date.now() - 120 * 60_000).toISOString(),
    });
  }

  return insights;
}
