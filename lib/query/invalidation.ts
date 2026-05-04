import type { QueryClient } from "@tanstack/react-query";

/**
 * Centralized query invalidation map.
 *
 * After any mutation, certain query keys go stale. Rather than each hook
 * remembering its own invalidation list, we centralize that knowledge here.
 *
 * Usage:
 *   onSuccess: () => invalidateAfter(qc, "transaction.flag")
 *
 * The mutation NAMES match the action handler names in lib/seed/actions.ts —
 * so the same vocabulary describes both "what happened" and "what's stale".
 *
 * Cascade examples:
 *   - flag tx → tx list, alert list (new alert), audit log (new entry),
 *               dashboard KPIs (counts), customer profile
 *   - case transition → case list, linked alerts, audit, dashboard
 */

// All known mutation events in the platform. Adding one here is the only
// place you need to think about cascade.
export type MutationEvent =
  | "transaction.flag"
  | "transaction.block"
  | "alert.assign"
  | "alert.resolve"
  | "alert.escalate"
  | "case.transition"
  | "case.create"
  | "kyc.approve"
  | "kyc.reject"
  | "kyc.verifyDocument"
  | "kyc.requestMoreDocs";

// Top-level query namespaces, matching the queryKey prefixes used by features.
// (transactions service uses ["transactions", ...], alerts uses ["alerts", ...])
const KEYS = {
  transactions: ["transactions"] as const,
  alerts: ["alerts"] as const,
  cases: ["cases"] as const,
  kyc: ["kyc"] as const,
  audit: ["audit"] as const,
  dashboard: ["dashboard"] as const,
  sentinel: ["sentinel"] as const,
};

/**
 * For each mutation event, the list of namespaces that go stale.
 * Conservative: when in doubt, invalidate. The bandwidth cost is low,
 * the bug cost (showing stale numbers in a fintech UI) is high.
 */
const CASCADE: Record<MutationEvent, ReadonlyArray<readonly string[]>> = {
  // Tx flag/block: alerts get new entry, audit log writes, dashboard counts shift,
  // customer profile sees risk band change
  "transaction.flag":     [KEYS.transactions, KEYS.alerts, KEYS.audit, KEYS.dashboard, KEYS.kyc],
  "transaction.block":    [KEYS.transactions, KEYS.alerts, KEYS.audit, KEYS.dashboard, KEYS.kyc],
  // Alert mutations: just alerts + audit + dashboard. (Resolve doesn't move
  // any tx state, so transactions don't refetch.)
  "alert.assign":         [KEYS.alerts, KEYS.audit, KEYS.dashboard],
  "alert.resolve":        [KEYS.alerts, KEYS.audit, KEYS.dashboard],
  // Escalate creates a case
  "alert.escalate":       [KEYS.alerts, KEYS.cases, KEYS.audit, KEYS.dashboard],
  // Case transitions ripple back to alerts (case state mirrors)
  "case.transition":      [KEYS.cases, KEYS.alerts, KEYS.audit, KEYS.dashboard],
  "case.create":          [KEYS.cases, KEYS.alerts, KEYS.audit, KEYS.dashboard],
  // KYC mutations
  "kyc.approve":          [KEYS.kyc, KEYS.audit, KEYS.dashboard],
  "kyc.reject":           [KEYS.kyc, KEYS.audit, KEYS.dashboard],
  "kyc.verifyDocument":   [KEYS.kyc],
  "kyc.requestMoreDocs":  [KEYS.kyc, KEYS.audit],
};

/**
 * Invalidate all query keys affected by a mutation event.
 *
 * Call this in the `onSuccess` of every mutation hook. It's the only place
 * that needs to know about cross-feature staleness.
 */
export function invalidateAfter(qc: QueryClient, event: MutationEvent): void {
  const namespaces = CASCADE[event];
  for (const ns of namespaces) {
    qc.invalidateQueries({ queryKey: ns as readonly unknown[] });
  }
}
