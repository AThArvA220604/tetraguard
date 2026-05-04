import { SetMetadata } from "@nestjs/common";

export const AUDIT_ACTION_KEY = "auditAction";

export interface AuditMeta {
  action: string;        // e.g. "case.transition"
  entityType: "alert" | "case" | "customer" | "transaction" | "rule" | "user";
}

/**
 * Mark a controller method as auditable. The AuditInterceptor will write
 * an append-only row when the method completes successfully.
 *
 * Service methods can return { ...response, _audit: { before, after, entityId } }
 * to capture the state diff. The interceptor strips _audit before responding.
 */
export const Audit = (action: string, entityType: AuditMeta["entityType"]) =>
  SetMetadata(AUDIT_ACTION_KEY, { action, entityType });
