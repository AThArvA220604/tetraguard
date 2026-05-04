import { NextResponse } from "next/server";
import { getMlClient } from "@/lib/ml/client";
import { isQueueEnabled } from "@/lib/queue/score-queue";

/**
 * Health endpoint.
 *
 * Reports status of the web tier and any downstream services. Used by:
 *   - Docker healthcheck (just looks for HTTP 200 — body content optional)
 *   - Internal monitoring dashboards
 *   - Smoke tests after deploy
 *
 * The endpoint always returns 200 if the web tier itself is up, even if
 * downstream services are degraded. Callers inspect the body for component
 * health. This is the right pattern: "the web tier is up but ML is down"
 * is genuinely different from "the web tier is down".
 */

export const runtime = "nodejs";    // can't be edge — uses axios + ioredis

export async function GET() {
  const mlClient = getMlClient();
  const mlStatus = mlClient.getStatus();

  // Active probe to ML service. ~800ms timeout in the client itself.
  const mlHealth = await mlClient.healthCheck();

  return NextResponse.json({
    status: "ok",
    service: "tetraguard-web",
    timestamp: new Date().toISOString(),
    components: {
      ml_service: {
        reachable: mlHealth.ok,
        model_loaded: mlHealth.modelLoaded,
        model_version: mlHealth.version ?? null,
        circuit_breaker: mlStatus.breakerOpen ? "open" : "closed",
        consecutive_failures: mlStatus.consecutiveFailures,
      },
      queue: {
        enabled: isQueueEnabled(),
        // In production we'd check Redis with a PING here; for now just
        // report whether the queue is wired in.
      },
    },
  });
}
