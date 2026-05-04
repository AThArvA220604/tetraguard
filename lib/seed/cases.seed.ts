import type { Alert, Case, CasePriority, CaseState } from "@/types";
import type { SeededCustomer } from "./customers.seed";

/**
 * Case seed — derived from alerts.
 *
 * Cases are created for customers with 3+ alerts. They bundle the customer's
 * alerts and progress through the case state machine based on customer profile:
 *   - high_risk (sanctions hit):   escalated, SAR filed
 *   - high_risk (other):           investigating or escalated
 *   - elevated:                    new or investigating
 *
 * Each case is linked to the alerts via caseId — and we also write the
 * caseId back onto the alerts (mutate the alert array) so navigation works
 * in both directions: alert → case AND case → alerts.
 */

const ANALYSTS = [
  { id: "u_investigator", name: "Priya Sharma" },
  { id: "u_mlro", name: "Sarah Chen" },
  { id: "u_compliance", name: "Diego Alvarez" },
];

function priorityFor(profile: SeededCustomer["_profile"], alertCount: number): CasePriority {
  if (profile === "high_risk" && alertCount >= 8) return "urgent";
  if (profile === "high_risk") return "high";
  if (alertCount >= 5) return "medium";
  return "low";
}

function stateFor(
  profile: SeededCustomer["_profile"],
  sanctionsHit: boolean,
  index: number
): { state: CaseState; sarFiled: boolean; closed: boolean; resolution?: string } {
  if (sanctionsHit) {
    return {
      state: "escalated",
      sarFiled: true,
      closed: false,
      resolution: undefined,
    };
  }
  // Spread the rest across the lifecycle by index for visual variety
  const r = index % 7;
  if (r === 0) return { state: "new", sarFiled: false, closed: false };
  if (r === 1) return { state: "investigating", sarFiled: false, closed: false };
  if (r === 2) return { state: "investigating", sarFiled: false, closed: false };
  if (r === 3) return { state: "escalated", sarFiled: false, closed: false };
  if (r === 4) return { state: "pending_review", sarFiled: true, closed: false };
  if (r === 5) {
    return {
      state: "resolved",
      sarFiled: false,
      closed: true,
      resolution: "Reviewed; activity consistent with stated business purpose. Cleared.",
    };
  }
  return {
    state: "closed",
    sarFiled: true,
    closed: true,
    resolution: "SAR filed with FinCEN. Customer placed on enhanced ongoing monitoring.",
  };
}

interface CaseSeedDeps {
  customers: SeededCustomer[];
  alerts: Alert[];
}

/**
 * Build cases AND mutate the alerts array to set caseId on each linked alert.
 */
export function buildCases({ customers, alerts }: CaseSeedDeps): Case[] {
  // Group alerts by customer
  const alertsByCustomer = new Map<string, Alert[]>();
  for (const alert of alerts) {
    if (!alertsByCustomer.has(alert.customerId)) alertsByCustomer.set(alert.customerId, []);
    alertsByCustomer.get(alert.customerId)!.push(alert);
  }

  const cases: Case[] = [];
  let caseCounter = 1;

  // Sort customers by alert count desc so urgent cases get the lowest numbers
  const customersByAlertCount = customers
    .map((c) => ({ customer: c, alerts: alertsByCustomer.get(c.id) ?? [] }))
    .filter((entry) => entry.alerts.length >= 3)
    .sort((a, b) => b.alerts.length - a.alerts.length);

  customersByAlertCount.forEach(({ customer, alerts: custAlerts }, idx) => {
    const id = `case_${String(caseCounter).padStart(6, "0")}`;
    const caseNumber = `TG-2026-${String(4100 + caseCounter).padStart(5, "0")}`;
    const { state, sarFiled, closed, resolution } = stateFor(
      customer._profile,
      customer.sanctionsHit,
      idx
    );
    const priority = priorityFor(customer._profile, custAlerts.length);

    // Earliest alert time = case open time
    const sortedAlerts = custAlerts
      .slice()
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const openedAt = sortedAlerts[0].createdAt;
    const closedAt = closed
      ? new Date(new Date(openedAt).getTime() + 36 * 3_600_000).toISOString()
      : undefined;

    const assignedTo =
      state === "new" ? undefined : ANALYSTS[caseCounter % ANALYSTS.length];

    const linkedAlertIds = custAlerts.map((a) => a.id);

    cases.push({
      id,
      caseNumber,
      customerId: customer.id,
      customerName: customer.legalName,
      state,
      priority,
      assignedTo,
      alertIds: linkedAlertIds,
      openedAt,
      closedAt,
      resolution,
      sarFiled,
    });

    // Mutate alerts to point back at this case
    for (const alert of custAlerts) {
      alert.caseId = id;
    }

    caseCounter++;
  });

  return cases;
}
