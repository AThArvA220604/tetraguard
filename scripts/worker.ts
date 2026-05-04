/**
 * Worker process entry point.
 *
 * Runs as a separate process from the Next.js web tier so it can be scaled
 * horizontally. In docker-compose this becomes its own service.
 *
 * Run locally:
 *   USE_QUEUE=true ML_SERVICE_URL=http://localhost:8001 REDIS_URL=redis://localhost:6379 \
 *     npx tsx scripts/worker.ts
 *
 * In production the worker should be deployed alongside the web tier with
 * the same env vars but a different start command. K8s/ECS task definition
 * handles the lifecycle.
 */

import { startWorker, shutdown } from "@/lib/queue/score-queue";
import { getMlClient } from "@/lib/ml/client";

async function main() {
  console.log("[worker] Starting Tetraguard scoring worker…");
  console.log(`[worker] ML_SERVICE_URL=${process.env.ML_SERVICE_URL ?? "http://localhost:8001"}`);
  console.log(`[worker] REDIS_URL=${process.env.REDIS_URL ?? "redis://localhost:6379"}`);

  // Probe the ML service so we fail fast if it's unreachable.
  // The worker keeps running either way — the orchestrator handles ML failure
  // gracefully — but logging the state at boot is useful for ops.
  const mlClient = getMlClient();
  const health = await mlClient.healthCheck();
  if (health.ok) {
    console.log(`[worker] ML service: OK (model ${health.version ?? "unknown"})`);
  } else {
    console.warn(
      `[worker] ML service: UNAVAILABLE. Worker will start anyway — orchestrator will fall back to rule-only scoring.`
    );
  }

  const worker = startWorker();
  console.log("[worker] Ready, waiting for jobs…");

  // Graceful shutdown on signals
  const onSignal = async (signal: string) => {
    console.log(`[worker] Received ${signal}, shutting down gracefully…`);
    await shutdown(worker);
    console.log("[worker] Shutdown complete");
    process.exit(0);
  };
  process.on("SIGINT", () => void onSignal("SIGINT"));
  process.on("SIGTERM", () => void onSignal("SIGTERM"));
}

main().catch((error) => {
  console.error("[worker] Fatal error:", error);
  process.exit(1);
});
