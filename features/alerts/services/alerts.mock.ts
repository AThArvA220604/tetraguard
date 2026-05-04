import { SEED } from "@/lib/seed";
import type { Alert } from "@/types";

/**
 * Alerts mock — view over SEED.alerts.
 * Mutations made by the alerts service (assign, resolve, escalate) update
 * SEED.alerts in place; cross-feature consumers (dashboard, audit) see them.
 */
export const MOCK_ALERTS: Alert[] = SEED.alerts;
