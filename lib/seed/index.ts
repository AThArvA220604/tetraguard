import type { Alert, AuditEntry, Case, Customer, Transaction } from "@/types";
import { scoreAllTransactions, type ScoredTransaction } from "@/lib/aml/rule-engine";
import { buildCustomers, type SeededCustomer } from "./customers.seed";
import { buildTransactions } from "./transactions.seed";
import { buildAlerts } from "./alerts.seed";
import { buildCases } from "./cases.seed";
import { buildAuditEntries } from "./audit.seed";

/**
 * The seed registry.
 *
 * THIS IS THE SINGLE SOURCE OF TRUTH for all mock data in the platform.
 * Every feature's mock service reads from this registry instead of generating
 * its own data. Mutations also write back here, so when one feature changes
 * something, every other feature sees the change.
 *
 * Build order matters:
 *   1. customers (independent)
 *   2. transactions (need customers for profiles)
 *   3. score transactions (mutates transactions in place)
 *   4. alerts (derived from rule hits)
 *   5. cases (derived from alerts; mutates alerts to set caseId)
 */

interface SeedRegistry {
  customers: SeededCustomer[];
  transactions: Transaction[];
  scored: ScoredTransaction[];
  // ScoredTransaction by tx id — for the explanation panel
  scoredByTxId: Map<string, ScoredTransaction>;
  alerts: Alert[];
  cases: Case[];
  audit: AuditEntry[];
}

function buildRegistry(): SeedRegistry {
  // 1. Customers
  const customers = buildCustomers();

  // 2. Transactions (status/score not yet set)
  const transactions = buildTransactions(customers);

  // 3. Score with rule engine — mutates transactions in place
  const profilesByCustomerId = new Map(
    customers.map((c) => [c.id, { sanctionsHit: c.sanctionsHit, pepStatus: c.pepStatus }])
  );
  const scored = scoreAllTransactions(transactions, profilesByCustomerId);
  const scoredByTxId = new Map(scored.map((s) => [s.txId, s]));

  // 4. Alerts derived from rule hits
  const txById = new Map(
    transactions.map((t) => [t.id, { customerId: t.customerId, amountUsd: t.amountUsd, occurredAt: t.occurredAt }])
  );
  const alerts = buildAlerts({ customers, scored, txById });

  // 5. Cases bundle alerts (also mutates alerts to set caseId)
  const cases = buildCases({ customers, alerts });

  // 6. Audit log — derived from existing entities so the trail is consistent
  const audit = buildAuditEntries({ customers, alerts, cases });

  return { customers, transactions, scored, scoredByTxId, alerts, cases, audit };
}

// Build once at module load. This is fine because seedRandom is deterministic
// and the build is < 50ms even at 40 customers / ~3K transactions.
export const SEED: SeedRegistry = buildRegistry();

/**
 * For debugging in dev only. Writes counts to console once.
 */
if (typeof window === "undefined" && process.env.NODE_ENV !== "production") {
  const flagged = SEED.transactions.filter((t) => t.status === "flagged").length;
  const blocked = SEED.transactions.filter((t) => t.status === "blocked").length;
  const reviewing = SEED.transactions.filter((t) => t.status === "reviewing").length;
  // eslint-disable-next-line no-console
  console.log(
    `[seed] ${SEED.customers.length} customers, ${SEED.transactions.length} transactions ` +
    `(flagged=${flagged}, blocked=${blocked}, reviewing=${reviewing}), ` +
    `${SEED.alerts.length} alerts, ${SEED.cases.length} cases, ${SEED.audit.length} audit entries`
  );
}

// Re-export types for convenience so feature code can stay decoupled
export type { SeededCustomer, ScoredTransaction };

/**
 * Conveniences for cross-feature lookup. These are O(n) on first call;
 * for the demo dataset that's fine. If we ever need O(1), wrap in Maps.
 */
export const seedQueries = {
  customerById: (id: string): SeededCustomer | undefined =>
    SEED.customers.find((c) => c.id === id),

  customersByName: (query: string): SeededCustomer[] => {
    const q = query.toLowerCase();
    return SEED.customers.filter((c) => c.legalName.toLowerCase().includes(q));
  },

  transactionsByCustomerId: (customerId: string): Transaction[] =>
    SEED.transactions.filter((t) => t.customerId === customerId),

  alertsByCustomerId: (customerId: string): Alert[] =>
    SEED.alerts.filter((a) => a.customerId === customerId),

  casesByCustomerId: (customerId: string): Case[] =>
    SEED.cases.filter((c) => c.customerId === customerId),

  alertsByCaseId: (caseId: string): Alert[] =>
    SEED.alerts.filter((a) => a.caseId === caseId),

  alertByTransactionId: (txId: string): Alert | undefined =>
    SEED.alerts.find((a) => a.transactionId === txId),

  scoreForTx: (txId: string): ScoredTransaction | undefined =>
    SEED.scoredByTxId.get(txId),
};
