import { SEED, seedQueries } from "@/lib/seed";
import type { Case } from "@/types";
import type { CaseTimelineEntry } from "../types";

/**
 * Cases mock — view over SEED.cases. Same pattern as alerts.
 */
export const MOCK_CASES: Case[] = SEED.cases;

/**
 * Build a case timeline from its actual linked alerts and state.
 * Every event has a real reference (an alert ID, a transition reason).
 */
export function buildMockCaseTimeline(c: Case): CaseTimelineEntry[] {
  const linkedAlerts = seedQueries.alertsByCaseId(c.id);
  const baseTs = new Date(c.openedAt).getTime();
  const entries: CaseTimelineEntry[] = [];

  // Initial event
  entries.push({
    id: `cev_${c.id}_open`,
    ts: c.openedAt,
    kind: "created",
    actor: { id: "u_investigator", name: "Priya Sharma", role: "investigator" },
    detail: `Case opened, bundling ${linkedAlerts.length} alert${linkedAlerts.length === 1 ? "" : "s"} for ${c.customerName}.`,
  });

  // One event per linked alert, ordered by their createdAt
  linkedAlerts
    .slice()
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .forEach((alert, i) => {
      entries.push({
        id: `cev_${c.id}_alert_${alert.id}`,
        ts: new Date(new Date(alert.createdAt).getTime() + 60_000).toISOString(),
        kind: "alert_linked",
        actor: { id: "sys", name: "Alert service", role: "system" },
        detail: `Linked alert ${alert.id}: ${alert.ruleName}.`,
      });
    });

  // State transitions
  if (["investigating", "escalated", "pending_review", "resolved", "closed"].includes(c.state)) {
    entries.push({
      id: `cev_${c.id}_invest`,
      ts: new Date(baseTs + 30 * 60_000).toISOString(),
      kind: "transition",
      actor: c.assignedTo
        ? { ...c.assignedTo, role: "investigator" }
        : { id: "u_investigator", name: "Priya Sharma", role: "investigator" },
      detail: "Started investigation. Reviewing customer history and counterparty relationships.",
      metadata: { from: "new", to: "investigating" },
    });
  }

  if (["escalated", "pending_review", "resolved", "closed"].includes(c.state)) {
    entries.push({
      id: `cev_${c.id}_escalate`,
      ts: new Date(baseTs + 10 * 3600_000).toISOString(),
      kind: "transition",
      actor: c.assignedTo
        ? { ...c.assignedTo, role: "investigator" }
        : { id: "u_investigator", name: "Priya Sharma", role: "investigator" },
      detail: "Escalated to MLRO for SAR review. Confidence high.",
      metadata: { from: "investigating", to: "escalated" },
    });
  }

  if (c.sarFiled) {
    entries.push({
      id: `cev_${c.id}_sar`,
      ts: new Date(baseTs + 18 * 3600_000).toISOString(),
      kind: "sar_filed",
      actor: { id: "u_mlro", name: "Sarah Chen", role: "mlro" },
      detail: `SAR filed with FinCEN. Reference SAR-2026-04-${String(parseInt(c.id.replace(/\D/g, ""), 10) + 1500).slice(-4)}.`,
    });
  }

  if ((c.state === "closed" || c.state === "resolved") && c.closedAt) {
    entries.push({
      id: `cev_${c.id}_close`,
      ts: c.closedAt,
      kind: "transition",
      actor: { id: "u_mlro", name: "Sarah Chen", role: "mlro" },
      detail: c.resolution ?? "Case closed.",
      metadata: { from: "pending_review", to: "closed" },
    });
  }

  return entries.reverse();
}
