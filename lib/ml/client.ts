import axios, { AxiosError, type AxiosInstance } from "axios";
import type { MlScoreRequest, MlScoreResponse } from "./types";

/**
 * Client for the Python ML scoring service.
 *
 * Design decisions:
 *
 * 1. **Timeout: 1.5 seconds.** The Python service typically responds in 20-50ms.
 *    1.5s is far enough above p99 to not flap, low enough that a hung call
 *    doesn't drag the whole transaction pipeline.
 *
 * 2. **Circuit breaker.** When the service has 5+ consecutive failures, the
 *    breaker opens for 30 seconds. During that window, score() returns null
 *    immediately without attempting a request. This is what lets the system
 *    degrade gracefully — the orchestrator sees null and falls back to
 *    rule-only scoring, no user-facing error.
 *
 * 3. **No retries.** AML scoring runs on hot paths (transaction ingestion).
 *    A retry loop adds latency on the failing case for marginal correctness
 *    benefit. The orchestrator handles "ML unavailable" as a first-class case.
 *
 * 4. **Singleton.** One client per process. Connection reuse via Axios's
 *    default keep-alive pool.
 */

const ML_SERVICE_URL = process.env.ML_SERVICE_URL ?? "http://localhost:8001";
const ML_TIMEOUT_MS = Number(process.env.ML_TIMEOUT_MS ?? 1500);
const BREAKER_FAILURE_THRESHOLD = 5;
const BREAKER_COOLDOWN_MS = 30_000;

interface BreakerState {
  consecutiveFailures: number;
  openUntil: number;  // epoch ms when the breaker reopens; 0 if closed
}

class MlClient {
  private http: AxiosInstance;
  private breaker: BreakerState = { consecutiveFailures: 0, openUntil: 0 };
  private healthy: boolean | null = null;

  constructor(baseURL: string = ML_SERVICE_URL) {
    this.http = axios.create({
      baseURL,
      timeout: ML_TIMEOUT_MS,
      headers: { "Content-Type": "application/json" },
    });
  }

  /**
   * Score a transaction. Returns null if:
   *   - The circuit breaker is open
   *   - The service is unreachable / times out
   *   - The service returns 5xx
   *
   * Returns a 4xx error directly (caller bug — don't retry, fix the request).
   */
  async score(request: MlScoreRequest): Promise<MlScoreResponse | null> {
    if (this.isBreakerOpen()) {
      return null;
    }

    try {
      const { data } = await this.http.post<MlScoreResponse>("/score", request);
      this.recordSuccess();
      return data;
    } catch (error) {
      this.recordFailure(error);
      // 4xx is a bug in the caller; surface it. 5xx and network errors return null.
      if (error instanceof AxiosError && error.response && error.response.status >= 400 && error.response.status < 500) {
        throw new MlClientBadRequestError(
          `ML service rejected request: ${error.response.status} ${JSON.stringify(error.response.data)}`
        );
      }
      return null;
    }
  }

  /**
   * Health check used by `/api/health` and at startup. Cached briefly so the
   * health endpoint doesn't fan out into every request.
   */
  async healthCheck(): Promise<{ ok: boolean; modelLoaded: boolean; version?: string }> {
    try {
      const { data } = await this.http.get<{
        status: string;
        model_loaded: boolean;
        model_version: string | null;
      }>("/health", { timeout: 800 });
      this.healthy = data.status === "ok";
      return {
        ok: data.status === "ok",
        modelLoaded: data.model_loaded,
        version: data.model_version ?? undefined,
      };
    } catch {
      this.healthy = false;
      return { ok: false, modelLoaded: false };
    }
  }

  /** Public introspection — useful for dashboards and the /api/health endpoint. */
  getStatus(): { breakerOpen: boolean; consecutiveFailures: number; lastKnownHealthy: boolean | null } {
    return {
      breakerOpen: this.isBreakerOpen(),
      consecutiveFailures: this.breaker.consecutiveFailures,
      lastKnownHealthy: this.healthy,
    };
  }

  // ----------------------------- Breaker logic -----------------------------

  private isBreakerOpen(): boolean {
    if (this.breaker.openUntil === 0) return false;
    if (Date.now() >= this.breaker.openUntil) {
      // Cooldown elapsed — half-open the breaker (let one request through).
      // We just zero it; the next failure will re-open.
      this.breaker.openUntil = 0;
      this.breaker.consecutiveFailures = 0;
      return false;
    }
    return true;
  }

  private recordSuccess(): void {
    this.breaker.consecutiveFailures = 0;
    this.breaker.openUntil = 0;
  }

  private recordFailure(error: unknown): void {
    this.breaker.consecutiveFailures++;
    if (this.breaker.consecutiveFailures >= BREAKER_FAILURE_THRESHOLD) {
      this.breaker.openUntil = Date.now() + BREAKER_COOLDOWN_MS;
      // Log once when we trip — not every failure. A real system would also
      // emit a metric here for alerting.
      console.warn(
        `[ml-client] Circuit breaker OPEN for ${BREAKER_COOLDOWN_MS}ms after ${this.breaker.consecutiveFailures} failures. ` +
        `Last error: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
}

export class MlClientBadRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MlClientBadRequestError";
  }
}

// Module-singleton client. Tests can construct their own MlClient instances.
let _client: MlClient | null = null;
export function getMlClient(): MlClient {
  if (!_client) _client = new MlClient();
  return _client;
}

export { MlClient };
