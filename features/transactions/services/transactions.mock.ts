import { SEED, seedQueries } from "@/lib/seed";
import type { Transaction } from "@/types";
import type { TransactionTimelineEvent } from "../types";

/**
 * Transactions mock — now a thin view over the canonical seed registry.
 * The data itself lives in lib/seed; this file just exposes the Transaction[]
 * for the existing service code to consume. Mutations made by the service
 * (flag, block) update the SEED.transactions array in place, so every other
 * feature reading from the seed sees the changes.
 */
export const MOCK_TRANSACTIONS: Transaction[] = SEED.transactions;

/**
 * Build a timeline for a single transaction. The timeline now reflects
 * actual rule hits — if the rule engine fired structuring, the timeline
 * shows the structuring detail instead of a generic "Flagged" event.
 */
export function generateMockTimeline(tx: Transaction): TransactionTimelineEvent[] {
  const ts = new Date(tx.occurredAt).getTime();
  const scored = seedQueries.scoreForTx(tx.id);

  const events: TransactionTimelineEvent[] = [
    {
      id: `ev_${tx.id}_1`,
      ts: new Date(ts).toISOString(),
      kind: "created",
      actor: { id: "sys", name: "Payment rails", type: "system" },
      detail: `Transaction received via ${tx.channel.toUpperCase()} from ${tx.counterpartyName ?? "counterparty"}.`,
    },
    {
      id: `ev_${tx.id}_2`,
      ts: new Date(ts + 80).toISOString(),
      kind: "scored",
      actor: { id: "sys", name: "AML rule engine", type: "system" },
      detail: scored && scored.hits.length > 0
        ? `Risk score ${scored.riskScore}/100 — ${scored.hits.length} rule${scored.hits.length === 1 ? "" : "s"} fired (${scored.hits.map(h => h.ruleId).join(", ")}).`
        : `Risk score ${tx.riskScore}/100 — no rules fired.`,
    },
  ];

  if (tx.status !== "cleared" && scored) {
    scored.hits.slice(0, 3).forEach((hit, i) => {
      events.push({
        id: `ev_${tx.id}_rule_${i}`,
        ts: new Date(ts + 120 + i * 40).toISOString(),
        kind: "flagged",
        actor: { id: "sys", name: hit.ruleName, type: "system" },
        detail: hit.detail,
      });
    });

    events.push({
      id: `ev_${tx.id}_alert`,
      ts: new Date(ts + 600).toISOString(),
      kind: "alert_generated",
      actor: { id: "sys", name: "Alert service", type: "system" },
      detail: "Alert generated and routed to investigations queue.",
    });
  }

  if (tx.status === "blocked") {
    events.push({
      id: `ev_${tx.id}_blocked`,
      ts: new Date(ts + 1200_000).toISOString(),
      kind: "blocked",
      actor: { id: "u_mlro", name: "Sarah Chen", type: "user" },
      detail: "Transaction blocked pending investigation.",
    });
  }

  return events.reverse();
}
