/**
 * Export SEED data to JSON for the Python ML service to train on.
 *
 * Run from project root:
 *   npx tsx ml-service/scripts/export-seed-for-training.ts
 *
 * Output: ml-service/training/seed-export.json
 *
 * The Python trainer (ml-service/training/train.py) reads this file and
 * builds the feature matrix. Keeping the export step explicit (rather than
 * having Python try to parse the TypeScript seed) means the data contract
 * is visible and reviewable.
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { SEED, seedQueries } from "@/lib/seed";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(__dirname, "../training/seed-export.json");

interface ExportedRow {
  transaction_id: string;
  customer_id: string;
  amount_usd: number;
  channel: string;
  occurred_at: string;
  origin_country: string | null;
  destination_country: string | null;
  counterparty_id: string | null;
  // Customer context
  account_age_days: number;
  total_transaction_count: number;
  is_pep: boolean;
  has_sanctions_hit: boolean;
  home_country: string;
  // Recent activity (computed from seed)
  velocity_1h: number;
  velocity_24h: number;
  customer_avg_amount: number;
  customer_amount_stddev: number;
  counterparty_seen_count: number;
  // Label — used for evaluation only, NOT a training signal for IsolationForest
  // (which is unsupervised). We use it to validate that the model learned
  // patterns aligned with the rule engine's decisions.
  rule_engine_label: "cleared" | "reviewing" | "flagged" | "blocked";
  rule_engine_score: number;
}

console.log("[export] Loading SEED…");
console.log(
  `[export] ${SEED.customers.length} customers, ` +
    `${SEED.transactions.length} transactions, ` +
    `${SEED.alerts.length} alerts, ` +
    `${SEED.cases.length} cases`
);

const rows: ExportedRow[] = [];

// Pre-compute customer aggregates so we don't recompute per transaction
const customerStats = new Map<string, { avg: number; std: number; counterpartyCounts: Map<string, number> }>();
for (const customer of SEED.customers) {
  const txs = seedQueries.transactionsByCustomerId(customer.id);
  if (txs.length === 0) continue;

  const amounts = txs.map((t) => t.amount.amount);
  const avg = amounts.reduce((s, a) => s + a, 0) / amounts.length;
  const variance = amounts.reduce((s, a) => s + (a - avg) ** 2, 0) / amounts.length;
  const std = Math.sqrt(variance);

  const counterpartyCounts = new Map<string, number>();
  for (const tx of txs) {
    if (tx.counterpartyId) {
      counterpartyCounts.set(
        tx.counterpartyId,
        (counterpartyCounts.get(tx.counterpartyId) ?? 0) + 1
      );
    }
  }

  customerStats.set(customer.id, { avg, std, counterpartyCounts });
}

// Build rows
for (const tx of SEED.transactions) {
  const customer = seedQueries.customerById(tx.customerId);
  if (!customer) continue;
  const stats = customerStats.get(tx.customerId);
  if (!stats) continue;

  // Velocity windows: count transactions in this customer's history within 1h / 24h of THIS tx
  const txTime = new Date(tx.occurredAt).getTime();
  const customerTxs = seedQueries.transactionsByCustomerId(tx.customerId);
  let velocity_1h = 0;
  let velocity_24h = 0;
  for (const peer of customerTxs) {
    if (peer.id === tx.id) continue;
    const peerTime = new Date(peer.occurredAt).getTime();
    const deltaMs = Math.abs(peerTime - txTime);
    if (deltaMs <= 3_600_000) velocity_1h++;
    if (deltaMs <= 86_400_000) velocity_24h++;
  }

  const accountAgeDays = Math.floor(
    (Date.now() - new Date(customer.createdAt).getTime()) / 86_400_000
  );

  const counterpartySeenCount = tx.counterpartyId
    ? (stats.counterpartyCounts.get(tx.counterpartyId) ?? 1) - 1 // exclude self
    : 0;

  // Use the existing rule engine status as a quasi-label
  const label: ExportedRow["rule_engine_label"] = tx.status;

  rows.push({
    transaction_id: tx.id,
    customer_id: tx.customerId,
    amount_usd: tx.amount.amount,
    channel: tx.channel,
    occurred_at: tx.occurredAt,
    origin_country: tx.originCountry ?? null,
    destination_country: tx.destinationCountry ?? null,
    counterparty_id: tx.counterpartyId ?? null,
    account_age_days: accountAgeDays,
    total_transaction_count: customerTxs.length,
    is_pep: customer.pepStatus,
    has_sanctions_hit: customer.sanctionsHit,
    home_country: customer.countryCode,
    velocity_1h,
    velocity_24h,
    customer_avg_amount: stats.avg,
    customer_amount_stddev: stats.std,
    counterparty_seen_count: counterpartySeenCount,
    rule_engine_label: label,
    rule_engine_score: tx.riskScore,
  });
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(rows, null, 0));

console.log(`[export] Wrote ${rows.length} rows → ${outPath}`);
console.log(`[export] Label distribution:`);
const labelCounts: Record<string, number> = {};
rows.forEach((r) => {
  labelCounts[r.rule_engine_label] = (labelCounts[r.rule_engine_label] ?? 0) + 1;
});
Object.entries(labelCounts)
  .sort((a, b) => b[1] - a[1])
  .forEach(([label, count]) => {
    const pct = ((count / rows.length) * 100).toFixed(1);
    console.log(`  ${label.padEnd(10)} ${String(count).padStart(5)} (${pct}%)`);
  });
