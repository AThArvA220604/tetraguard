import type { Transaction, TxStatus } from "@/types";

/**
 * AML rule engine.
 *
 * This is THE source of truth for risk scoring across the platform:
 *   - Used at seed time to assign initial scores + statuses
 *   - Used at runtime when a transaction is created / re-evaluated
 *   - The "Why was this flagged?" panel reads the same RuleHit[] output
 *
 * Each rule examines a single transaction in the context of the customer's
 * recent transaction history and returns a hit (or null). Hits accumulate
 * into a final score 0-100 with optional band promotion to flagged/blocked.
 *
 * Rules are deliberately simple — this is a portfolio simulation, not a
 * production engine. But the structure here is exactly how production engines
 * work (Hummingbird, Sumsub, Sardine all use rule-and-score architectures).
 */

export interface RuleHit {
  ruleId: string;           // stable ID for cross-references
  ruleName: string;         // human label
  category: "structuring" | "velocity" | "geography" | "behavioral" | "sanctions";
  weight: number;           // 0-100, contribution to total risk score
  detail: string;           // concrete explanation with numbers
  // Concrete data points that fired this rule. Used by the explanation panel.
  evidence: Record<string, string | number | boolean>;
}

export interface ScoredTransaction {
  txId: string;
  riskScore: number;        // 0-100, capped
  status: TxStatus;         // derived from score + hits
  hits: RuleHit[];
  flaggedReason?: string;   // single-sentence summary for list views
}

const FATF_GREY_LIST = new Set(["KY", "CY", "MU", "PA", "VG", "BS", "AE"]);
const SANCTIONED_ADJACENT = new Set(["RU", "IR", "SY", "KP"]);

// ============================ Individual rules ============================

interface RuleContext {
  tx: Transaction;
  // All transactions for this customer, sorted newest first.
  // Includes `tx` itself.
  customerHistory: Transaction[];
  customerProfile?: { sanctionsHit: boolean; pepStatus: boolean };
}

function ruleStructuring(ctx: RuleContext): RuleHit | null {
  const { tx, customerHistory } = ctx;
  // Trigger: amount in [$9,000, $10,000) AND there are >= 3 other txs from
  // this customer in the same range within a 24-hour window.
  const amount = tx.amountUsd;
  if (amount < 9000 || amount >= 10_000) return null;

  const txTime = new Date(tx.occurredAt).getTime();
  const windowMs = 24 * 60 * 60 * 1000;
  const peers = customerHistory.filter((t) => {
    if (t.id === tx.id) return false;
    if (t.amountUsd < 9000 || t.amountUsd >= 10_000) return false;
    return Math.abs(new Date(t.occurredAt).getTime() - txTime) <= windowMs;
  });

  if (peers.length < 3) return null;

  return {
    ruleId: "STRUCT-001",
    ruleName: "Structuring near reporting threshold",
    category: "structuring",
    weight: 35,
    detail: `Amount $${amount.toFixed(0)} is within the $9,000–$10,000 structuring band, with ${peers.length} peer transactions in the same band within 24 hours. Pattern is designed to evade the $10,000 BSA reporting threshold.`,
    evidence: {
      amount,
      peerCount: peers.length,
      windowHours: 24,
      threshold: 10_000,
    },
  };
}

function ruleHighValueWire(ctx: RuleContext): RuleHit | null {
  const { tx } = ctx;
  if (tx.channel !== "wire" || tx.amountUsd < 100_000) return null;
  return {
    ruleId: "HVW-001",
    ruleName: "High-value wire transfer",
    category: "behavioral",
    weight: tx.amountUsd >= 500_000 ? 18 : 10,
    detail: `Wire transfer of $${tx.amountUsd.toLocaleString()} ${tx.amountUsd >= 500_000 ? "exceeds" : "approaches"} the high-value wire monitoring threshold.`,
    evidence: { amount: tx.amountUsd, channel: tx.channel },
  };
}

function ruleSanctionedJurisdiction(ctx: RuleContext): RuleHit | null {
  const dest = ctx.tx.destinationCountry;
  if (!dest || !SANCTIONED_ADJACENT.has(dest)) return null;
  return {
    ruleId: "SANC-001",
    ruleName: "Sanctioned-adjacent jurisdiction",
    category: "sanctions",
    weight: 30,
    detail: `Destination country ${dest} is on the sanctions-adjacent watch list. All transactions to this jurisdiction require enhanced review.`,
    evidence: { destinationCountry: dest },
  };
}

function ruleFatfGreyList(ctx: RuleContext): RuleHit | null {
  const dest = ctx.tx.destinationCountry;
  if (!dest || !FATF_GREY_LIST.has(dest)) return null;
  // Lower weight than sanctions — grey list is enhanced DD, not block.
  return {
    ruleId: "FATF-001",
    ruleName: "FATF grey-list jurisdiction",
    category: "geography",
    weight: 12,
    detail: `Destination country ${dest} is on the FATF grey list. Enhanced due diligence required.`,
    evidence: { destinationCountry: dest },
  };
}

function ruleOffHours(ctx: RuleContext): RuleHit | null {
  const { tx } = ctx;
  const hour = new Date(tx.occurredAt).getUTCHours();
  if (hour < 1 || hour > 5) return null;
  // Off-hours alone is weak; we score it low. Combined with other hits it adds up.
  return {
    ruleId: "BEH-001",
    ruleName: "Off-hours transaction",
    category: "behavioral",
    weight: 6,
    detail: `Transaction occurred at ${String(hour).padStart(2, "0")}:00 UTC, outside typical business hours. Mild signal on its own; significant when combined with other hits.`,
    evidence: { hourUtc: hour },
  };
}

function ruleVelocity(ctx: RuleContext): RuleHit | null {
  const { tx, customerHistory } = ctx;
  const txTime = new Date(tx.occurredAt).getTime();
  const windowMs = 60 * 60 * 1000; // 1 hour
  const recentCount = customerHistory.filter(
    (t) => Math.abs(new Date(t.occurredAt).getTime() - txTime) <= windowMs
  ).length;
  if (recentCount < 6) return null;
  return {
    ruleId: "VEL-001",
    ruleName: "High velocity",
    category: "velocity",
    weight: 15,
    detail: `${recentCount} transactions from this customer within 1 hour, exceeding the velocity baseline.`,
    evidence: { recentCount, windowHours: 1 },
  };
}

function ruleSanctionsHitCustomer(ctx: RuleContext): RuleHit | null {
  if (!ctx.customerProfile?.sanctionsHit) return null;
  return {
    ruleId: "SANC-002",
    ruleName: "Customer on sanctions watchlist",
    category: "sanctions",
    weight: 40,
    detail: `Customer has an active sanctions list match. All transactions for this customer require manual review by an MLRO.`,
    evidence: { customerSanctionsHit: true },
  };
}

function rulePepCounterparty(ctx: RuleContext): RuleHit | null {
  if (!ctx.customerProfile?.pepStatus) return null;
  if (ctx.tx.amountUsd < 25_000) return null;
  return {
    ruleId: "PEP-001",
    ruleName: "PEP transaction over threshold",
    category: "behavioral",
    weight: 10,
    detail: `Customer is a Politically Exposed Person and this transaction exceeds the $25,000 enhanced DD threshold for PEPs.`,
    evidence: { amount: ctx.tx.amountUsd, pepStatus: true },
  };
}

const ALL_RULES = [
  ruleStructuring,
  ruleHighValueWire,
  ruleSanctionedJurisdiction,
  ruleFatfGreyList,
  ruleOffHours,
  ruleVelocity,
  ruleSanctionsHitCustomer,
  rulePepCounterparty,
];

// ============================ Score derivation ============================

/**
 * Convert a list of rule hits into a final score and status.
 * The math:
 *   score = min(100, sum of hit weights)
 *   status =
 *     >= 80  → blocked
 *     >= 50  → flagged
 *     >= 25  → reviewing
 *     < 25   → cleared
 */
export function deriveScoreAndStatus(hits: RuleHit[]): { score: number; status: TxStatus } {
  const score = Math.min(100, Math.round(hits.reduce((s, h) => s + h.weight, 0)));
  const status: TxStatus =
    score >= 80 ? "blocked" :
    score >= 50 ? "flagged" :
    score >= 25 ? "reviewing" :
                  "cleared";
  return { score, status };
}

/**
 * Run all rules over a single transaction.
 *
 * `customerHistory` should include ALL of the customer's transactions
 * (including this one) so velocity/structuring rules have context.
 */
export function scoreTransaction(
  tx: Transaction,
  customerHistory: Transaction[],
  customerProfile?: { sanctionsHit: boolean; pepStatus: boolean }
): ScoredTransaction {
  const ctx: RuleContext = { tx, customerHistory, customerProfile };
  const hits = ALL_RULES.map((rule) => rule(ctx)).filter((h): h is RuleHit => h !== null);
  const { score, status } = deriveScoreAndStatus(hits);

  // The list-view "flaggedReason" is the highest-weight hit's name.
  const topHit = hits.slice().sort((a, b) => b.weight - a.weight)[0];
  const flaggedReason = topHit ? topHit.ruleName : undefined;

  return { txId: tx.id, riskScore: score, status, hits, flaggedReason };
}

/**
 * Score every transaction in the dataset. Mutates the transactions array
 * in place — assigning status, riskScore, and flaggedReason. Returns the
 * full ScoredTransaction[] for downstream alert generation.
 *
 * History is computed once per customer for efficiency.
 */
export function scoreAllTransactions(
  transactions: Transaction[],
  profilesByCustomerId: Map<string, { sanctionsHit: boolean; pepStatus: boolean }>
): ScoredTransaction[] {
  // Group transactions by customer for history lookup
  const byCustomer = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    if (!byCustomer.has(tx.customerId)) byCustomer.set(tx.customerId, []);
    byCustomer.get(tx.customerId)!.push(tx);
  }

  const scored: ScoredTransaction[] = [];

  for (const tx of transactions) {
    const history = byCustomer.get(tx.customerId) ?? [tx];
    const profile = profilesByCustomerId.get(tx.customerId);
    const result = scoreTransaction(tx, history, profile);

    // Mutate the transaction in place
    tx.riskScore = result.riskScore;
    tx.status = result.status;
    tx.flaggedReason = result.flaggedReason;

    scored.push(result);
  }

  return scored;
}
