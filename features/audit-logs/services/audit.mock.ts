import { SEED } from "@/lib/seed";
import type { AuditEntry } from "@/types";

/**
 * Audit mock — view over SEED.audit. New entries are appended via
 * lib/seed/actions.ts when actions fire at runtime.
 */
export const MOCK_AUDIT: AuditEntry[] = SEED.audit;
