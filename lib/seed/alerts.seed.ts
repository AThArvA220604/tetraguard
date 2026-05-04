import type { Alert, Severity } from "@/types";
import type { ScoredTransaction } from "@/lib/aml/rule-engine";
import type { SeededCustomer } from "./customers.seed";

/**
 * Alert seed — derived from rule hits, NOT random.
 *
 * The rule: if a transaction has rule hits with combined weight >= 25,
 * generate an alert for it. The alert's severity follows the transaction
 * status:
 *    blocked   → critical
 *    flagged   → high
 *    reviewing → medium
 *
 * This makes the alert list a faithful view of "what the rule engine flagged",
 * which is what a real AML platform produces.
 */

const ANALYSTS = [
  { id: "u_investigator", name: "Priya Sharma" },
  { id: "u_analyst", name: "James Okafor" },
  { id: "u_mlro", name: "Sarah Chen" },
  { id: "u_compliance", name: "Diego Alvarez" },
];

function severityFromScore(score: number): Severity {
  if (score >= 80) return "critical";
  if (score >= 50) return "high";
  if (score >= 25) return "medium";
  return "low";
}

interface AlertSeedDeps {
  customers: SeededCustomer[];
  scored: ScoredTransaction[];
  // The actual transactions, indexed by id so we can read amounts/dates
  txById: Map<string, { customerId: string; amountUsd: number; occurredAt: string }>;
}

export function buildAlerts({ customers, scored, txById }: AlertSeedDeps): Alert[] {
  const customerById = new Map(customers.map((c) => [c.id, c]));
  const alerts: Alert[] = [];
  let alertCounter = 1;

  for (const result of scored) {
    if (result.hits.length === 0) continue;
    if (result.riskScore < 25) continue;     // Below "reviewing" threshold

    const tx = txById.get(result.txId);
    if (!tx) continue;
    const customer = customerById.get(tx.customerId);
    if (!customer) continue;

    const topHit = result.hits.slice().sort((a, b) => b.weight - a.weight)[0];
    const severity = severityFromScore(result.riskScore);

    // Status distribution: most still open, some assigned, a few resolved
    // (creates realistic queue depth without leaving everything in 'open')
    const ageHours = (Date.now() - new Date(tx.occurredAt).getTime()) / 3_600_000;
    const r = ((alertCounter * 31) % 100) / 100;
    const status =
      ageHours < 4 ? "open" :
      ageHours < 24 && r < 0.3 ? "open" :
      ageHours < 24 ? "investigating" :
      ageHours < 72 && r < 0.5 ? "investigating" :
      ageHours < 72 && r < 0.8 ? "escalated" :
      r < 0.6 ? "resolved" :
                "investigating";

    const assignedTo =
      status === "open" ? undefined : ANALYSTS[(alertCounter + 1) % ANALYSTS.length];

    alerts.push({
      id: `alt_${String(alertCounter++).padStart(5, "0")}`,
      customerId: customer.id,
      customerName: customer.legalName,
      transactionId: tx.id ? result.txId : undefined,
      ruleId: topHit.ruleId,
      ruleName: topHit.ruleName,
      severity,
      status,
      title: `${topHit.ruleName} — ${customer.legalName}`,
      description: topHit.detail,
      assignedTo,
      caseId: undefined,    // populated by buildCases() below
      evidenceCount: result.hits.length + 2,  // hits + linked tx + customer profile
      createdAt: tx.occurredAt,
      resolvedAt: status === "resolved"
        ? new Date(new Date(tx.occurredAt).getTime() + 6 * 3_600_000).toISOString()
        : undefined,
    });
  }

  // Sort newest first
  alerts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return alerts;
}
