import { scoreTransaction } from "@/lib/aml/rule-engine";
import { SEED, seedQueries } from "@/lib/seed";
import type { Transaction } from "@/types";
import { getMlClient, MlClientBadRequestError } from "./client";
import { blendScores, type CombinedScore } from "./blend";
import type { MlScoreRequest } from "./types";
import { publishEvent } from "@/lib/realtime/event-bus";

/**
 * The transaction-scoring orchestrator.
 *
 * Pipeline:
 *   1. Resolve transaction + customer + activity context from SEED
 *   2. Run rule engine (synchronous, fast)
 *   3. Call Python ML service (async, may fail gracefully)
 *   4. Blend scores into final decision
 *   5. Write back to SEED.transactions (status, riskScore, flaggedReason)
 *   6. Update SEED.scoredByTxId so the explanation panel sees fresh data
 *
 * This is the function called by:
 *   - The BullMQ worker on transaction ingestion
 *   - The "re-score" action when a user re-evaluates a flagged tx
 *   - Tests that need to verify the full pipeline
 */

export interface OrchestratorResult {
  transactionId: string;
  combined: CombinedScore;
  durationMs: number;
  mlAvailable: boolean;
}

export async function scoreTransactionPipeline(
  transactionId: string
): Promise<OrchestratorResult> {
  const start = performance.now();

  // ---------- 1. Resolve context from SEED ----------
  const tx = SEED.transactions.find((t) => t.id === transactionId);
  if (!tx) {
    throw new Error(`Transaction ${transactionId} not found`);
  }

  const customer = seedQueries.customerById(tx.customerId);
  if (!customer) {
    throw new Error(`Customer ${tx.customerId} not found`);
  }

  const customerHistory = seedQueries.transactionsByCustomerId(tx.customerId);

  // ---------- 2. Rule engine ----------
  const ruleResult = scoreTransaction(
    tx,
    customerHistory,
    { sanctionsHit: customer.sanctionsHit, pepStatus: customer.pepStatus }
  );

  // ---------- 3. ML service ----------
  const mlRequest = buildMlRequest(tx, customer, customerHistory);
  const mlClient = getMlClient();

  let mlResponse;
  let mlAvailable = true;
  try {
    mlResponse = await mlClient.score(mlRequest);
    if (mlResponse === null) {
      mlAvailable = false;
    }
  } catch (error) {
    if (error instanceof MlClientBadRequestError) {
      // 4xx from ML service = bug in our request building. Re-throw so it surfaces.
      throw error;
    }
    mlResponse = null;
    mlAvailable = false;
  }

  // ---------- 4. Blend ----------
  const combined = blendScores({
    ruleScore: ruleResult.riskScore,
    ruleHits: ruleResult.hits,
    mlScore: mlResponse?.anomaly_score ?? null,
    mlContributions: mlResponse?.contributions ?? [],
    mlVersion: mlResponse?.model_version ?? null,
  });

  // ---------- 5. Persist back to SEED ----------
  tx.riskScore = combined.finalScore;
  tx.status = combined.status;
  tx.flaggedReason = combined.ruleHits[0]?.ruleName ?? (combined.mlScore && combined.mlScore >= 50 ? "ML anomaly detection" : undefined);

  // ---------- 6. Update scored cache so explanation panel reads fresh data ----------
  SEED.scoredByTxId.set(tx.id, {
    txId: tx.id,
    riskScore: combined.finalScore,
    status: combined.status,
    hits: combined.ruleHits,
    flaggedReason: tx.flaggedReason,
  });

  // ---------- 7. Push event to subscribers (SSE clients, tests, audit) ----------
  publishEvent({
    type: "transaction.scored",
    payload: {
      transactionId: tx.id,
      finalScore: combined.finalScore,
      status: combined.status,
      mlAvailable,
    },
  });

  const durationMs = Math.round(performance.now() - start);

  return {
    transactionId: tx.id,
    combined,
    durationMs,
    mlAvailable,
  };
}

/**
 * Build the request body for the ML service.
 * Computes velocity windows + customer aggregates from SEED.
 */
function buildMlRequest(
  tx: Transaction,
  customer: ReturnType<typeof seedQueries.customerById> & object,
  history: Transaction[]
): MlScoreRequest {
  const txTime = new Date(tx.occurredAt).getTime();

  // Velocity windows
  let velocity1h = 0;
  let velocity24h = 0;
  // Counterparty seen count
  let counterpartySeenCount = 0;
  // Amount aggregates
  const amounts: number[] = [];

  for (const peer of history) {
    if (peer.id === tx.id) continue;
    const peerTime = new Date(peer.occurredAt).getTime();
    const deltaMs = Math.abs(peerTime - txTime);
    if (deltaMs <= 3_600_000) velocity1h++;
    if (deltaMs <= 86_400_000) velocity24h++;
    amounts.push(peer.amountUsd);
    if (tx.counterpartyId && peer.counterpartyId === tx.counterpartyId) {
      counterpartySeenCount++;
    }
  }

  const avg = amounts.length > 0 ? amounts.reduce((s, a) => s + a, 0) / amounts.length : tx.amountUsd;
  const std = amounts.length > 0
    ? Math.sqrt(amounts.reduce((s, a) => s + (a - avg) ** 2, 0) / amounts.length)
    : 0;

  const accountAgeDays = Math.floor(
    (Date.now() - new Date(customer.createdAt).getTime()) / 86_400_000
  );

  return {
    transaction: {
      transaction_id: tx.id,
      customer_id: tx.customerId,
      amount_usd: tx.amountUsd,
      channel: tx.channel,
      occurred_at: tx.occurredAt,
      origin_country: tx.originCountry ?? null,
      destination_country: tx.destinationCountry ?? null,
      counterparty_id: tx.counterpartyId ?? null,
    },
    customer: {
      customer_id: customer.id,
      account_age_days: accountAgeDays,
      total_transaction_count: history.length,
      is_pep: customer.pepStatus,
      has_sanctions_hit: customer.sanctionsHit,
      home_country: customer.countryCode,
    },
    activity: {
      velocity_1h: velocity1h,
      velocity_24h: velocity24h,
      customer_avg_amount: avg,
      customer_amount_stddev: std,
      counterparty_seen_count: counterpartySeenCount,
    },
  };
}
