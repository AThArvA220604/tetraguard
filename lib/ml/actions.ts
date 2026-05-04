import { SEED } from "@/lib/seed";
import { makeAuditEntry } from "@/lib/seed/audit.seed";
import { scoreTransactionPipeline } from "@/lib/ml/orchestrator";
import { enqueueScoring, isQueueEnabled } from "@/lib/queue/score-queue";
import type { ActionActor } from "@/lib/seed/actions";
import type { CombinedScore } from "./blend";

/**
 * ML-aware actions that bridge the orchestrator into the existing
 * cascading-mutations layer (lib/seed/actions.ts).
 *
 * Two paths depending on whether the queue is enabled:
 *
 *   USE_QUEUE=false (mock dev):  call orchestrator inline, return result sync
 *   USE_QUEUE=true  (full stack): enqueue, return jobId; worker processes
 *
 * Both paths write the same audit entry shape, so the audit log doesn't care
 * which mode you're in.
 */

const DEFAULT_ACTOR: ActionActor = { id: "u_admin", name: "Atharva Patel", role: "admin" };

export interface IngestResult {
  mode: "sync" | "async";
  transactionId: string;
  // Populated only in sync mode — async returns jobId for the caller to await.
  combined?: CombinedScore;
  durationMs?: number;
  jobId?: string;
}

/**
 * Re-score a transaction with the full ML-aware pipeline.
 *
 * Synchronous when USE_QUEUE=false (mock), async-via-queue otherwise.
 * Audit entries are written either way.
 */
export async function rescoreTransactionWithMl(
  transactionId: string,
  actor: ActionActor = DEFAULT_ACTOR
): Promise<IngestResult> {
  if (isQueueEnabled()) {
    const jobId = await enqueueScoring({
      transactionId,
      triggeredBy: actor.id,
      reason: "manual rescore",
    });
    SEED.audit.unshift(
      makeAuditEntry({
        actor,
        action: "transaction.rescore_enqueued",
        entityType: "transaction",
        entityId: transactionId,
        after: { jobId },
      })
    );
    return { mode: "async", transactionId, jobId: jobId ?? undefined };
  }

  // Sync path — for mock-mode dev. Orchestrator persists the new score
  // back to SEED before returning.
  const tx = SEED.transactions.find((t) => t.id === transactionId);
  const before = tx
    ? { status: tx.status, riskScore: tx.riskScore }
    : undefined;

  const result = await scoreTransactionPipeline(transactionId);

  SEED.audit.unshift(
    makeAuditEntry({
      actor,
      action: "transaction.rescore",
      entityType: "transaction",
      entityId: transactionId,
      before,
      after: {
        status: result.combined.status,
        riskScore: result.combined.finalScore,
        ruleScore: result.combined.ruleScore,
        mlScore: result.combined.mlScore,
        modelVersion: result.combined.modelVersion,
        mlAvailable: result.mlAvailable,
        reasoning: result.combined.reasoning,
      },
    })
  );

  return {
    mode: "sync",
    transactionId,
    combined: result.combined,
    durationMs: result.durationMs,
  };
}
