import { Queue, Worker, type ConnectionOptions, type Job } from "bullmq";
import IORedis from "ioredis";
import { scoreTransactionPipeline } from "@/lib/ml/orchestrator";
import type { CombinedScore } from "@/lib/ml/blend";

/**
 * BullMQ pipeline for async transaction scoring.
 *
 * The story:
 *   1. Tx arrives at the API → enqueueScoring(txId) on the score-transaction queue
 *   2. Worker picks up the job (BullMQ handles concurrency, retries, backoff)
 *   3. Worker runs the orchestrator (rule engine + ML + blend)
 *   4. On success: result is published to a Redis pub/sub channel for the
 *      WebSocket layer (Step 3) to forward to clients
 *
 * Why async at all when the platform is mock-mode?
 *   - Demonstrates the production architecture
 *   - Realistic latency story: ML scoring is 20-50ms but in real systems
 *     it can spike. Async means a slow score doesn't block the API response.
 *   - BullMQ's retry/backoff is exactly what you want for the ML service
 *     occasionally being unavailable
 *
 * In strict mock mode (no Redis), the queue layer is bypassed — the tx
 * service calls the orchestrator directly. That's set by USE_QUEUE env var.
 */

export const QUEUE_NAME = "score-transaction";

let redisConnection: IORedis | null = null;
let queueInstance: Queue | null = null;

function getRedisConnection(): IORedis {
  if (!redisConnection) {
    const url = process.env.REDIS_URL ?? "redis://localhost:6379";
    redisConnection = new IORedis(url, {
      maxRetriesPerRequest: null,         // BullMQ requirement: retries handled by BullMQ
      enableReadyCheck: false,
      lazyConnect: true,                  // don't connect until first use
    });
    redisConnection.on("error", (err) => {
      // Log once, don't spam — the error stream from a Redis outage is huge
      // and IORedis already logs at the connection level.
      console.error("[queue] Redis connection error:", err.message);
    });
  }
  return redisConnection;
}

export function isQueueEnabled(): boolean {
  return process.env.USE_QUEUE === "true";
}

export function getQueue(): Queue {
  if (!queueInstance) {
    queueInstance = new Queue(QUEUE_NAME, {
      connection: getRedisConnection() as unknown as ConnectionOptions,
      defaultJobOptions: {
        attempts: 3,                          // retry up to 3 times
        backoff: { type: "exponential", delay: 500 },
        removeOnComplete: { count: 1000 },    // keep last 1000 successful jobs (debugging)
        removeOnFail: { count: 5000 },        // keep last 5000 failures (postmortems)
      },
    });
  }
  return queueInstance;
}

export interface ScoreJobData {
  transactionId: string;
  // The user/system actor who triggered the scoring. Audit trail uses this.
  triggeredBy: string;
  // Optional reason for re-scoring (e.g. "manual flag", "auto-ingestion")
  reason?: string;
}

export interface ScoreJobResult {
  transactionId: string;
  finalScore: number;
  status: CombinedScore["status"];
  mlAvailable: boolean;
  durationMs: number;
}

/**
 * Enqueue a transaction for scoring. Returns the job ID so callers can
 * subscribe to results via the pub/sub layer.
 *
 * If the queue is disabled (mock mode), returns null and the caller should
 * call scoreTransactionPipeline directly.
 */
export async function enqueueScoring(data: ScoreJobData): Promise<string | null> {
  if (!isQueueEnabled()) return null;

  const queue = getQueue();
  // Use the txId as the jobId so duplicate enqueues are idempotent — BullMQ
  // discards a job with an already-existing jobId.
  const job = await queue.add("score", data, { jobId: `score:${data.transactionId}` });
  return job.id ?? null;
}

/**
 * Start a worker process that consumes from the queue. Called from the
 * worker entry point (scripts/worker.ts) — NOT from API routes.
 *
 * Concurrency = 4 means 4 jobs run in parallel per worker process. Tune
 * based on ML service capacity. Each call to scoreTransactionPipeline
 * makes one outbound HTTP request to the Python service, which is itself
 * single-process by default.
 */
export function startWorker(): Worker<ScoreJobData, ScoreJobResult> {
  if (!isQueueEnabled()) {
    throw new Error("Cannot start worker: USE_QUEUE is not 'true'");
  }

  const worker = new Worker<ScoreJobData, ScoreJobResult>(
    QUEUE_NAME,
    async (job: Job<ScoreJobData>): Promise<ScoreJobResult> => {
      const { transactionId, triggeredBy, reason } = job.data;
      console.log(`[worker] Processing job ${job.id}: tx=${transactionId} by=${triggeredBy}${reason ? ` reason=${reason}` : ""}`);

      const result = await scoreTransactionPipeline(transactionId);

      console.log(
        `[worker] Done: tx=${transactionId} ` +
        `score=${result.combined.finalScore} status=${result.combined.status} ` +
        `ml=${result.mlAvailable ? "ok" : "unavailable"} ${result.durationMs}ms`
      );

      // Emit to pub/sub for the WebSocket layer (Step 3 wires this up)
      const redis = getRedisConnection();
      await redis.publish(
        "tx:scored",
        JSON.stringify({
          transactionId,
          finalScore: result.combined.finalScore,
          status: result.combined.status,
          mlAvailable: result.mlAvailable,
          triggeredBy,
        })
      );

      return {
        transactionId,
        finalScore: result.combined.finalScore,
        status: result.combined.status,
        mlAvailable: result.mlAvailable,
        durationMs: result.durationMs,
      };
    },
    {
      connection: getRedisConnection() as unknown as ConnectionOptions,
      concurrency: 4,
    }
  );

  worker.on("failed", (job, err) => {
    console.error(`[worker] Job ${job?.id} failed after ${job?.attemptsMade} attempts:`, err.message);
  });

  worker.on("completed", (job) => {
    // The body log above is enough; this just confirms BullMQ saw success.
    if (process.env.LOG_LEVEL === "debug") {
      console.log(`[worker] Job ${job.id} completed`);
    }
  });

  return worker;
}

/**
 * Graceful shutdown — close worker and Redis connection cleanly.
 * Called by signal handlers in scripts/worker.ts.
 */
export async function shutdown(worker?: Worker): Promise<void> {
  if (worker) {
    console.log("[queue] Closing worker…");
    await worker.close();
  }
  if (queueInstance) {
    console.log("[queue] Closing queue…");
    await queueInstance.close();
  }
  if (redisConnection) {
    redisConnection.disconnect();
  }
}
