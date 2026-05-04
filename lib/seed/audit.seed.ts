import type { Alert, AuditEntry, Case } from "@/types";
import type { SeededCustomer } from "./customers.seed";

/**
 * Audit seed — derived from existing entities in the seed.
 *
 * For every alert that is investigating/escalated/resolved, we synthesize
 * an audit entry showing the assignment. For every case whose state isn't
 * "new", we synthesize transition entries. The result is a believable
 * historical audit trail consistent with everything else in the platform.
 *
 * NEW audit entries — written when actions fire at runtime — are appended
 * to this array via the appendAudit() helper in actions.ts.
 */

const ANALYSTS = [
  { id: "u_investigator", name: "Priya Sharma", role: "investigator" },
  { id: "u_mlro", name: "Sarah Chen", role: "mlro" },
  { id: "u_admin", name: "Atharva Patel", role: "admin" },
  { id: "u_analyst", name: "James Okafor", role: "analyst" },
];

interface AuditSeedDeps {
  customers: SeededCustomer[];
  alerts: Alert[];
  cases: Case[];
}

let auditCounter = 1;
function nextAuditId(): string {
  return `audit_${String(auditCounter++).padStart(7, "0")}`;
}

function ipFor(actorId: string): string {
  // Stable per-actor IP so the audit log looks consistent
  const idx = parseInt(actorId.replace(/\D/g, ""), 10) || 1;
  return `10.${20 + (idx % 10)}.${100 + (idx % 50)}.${(idx * 7) % 256}`;
}

export function buildAuditEntries({ customers, alerts, cases }: AuditSeedDeps): AuditEntry[] {
  const entries: AuditEntry[] = [];

  // Login activity (4 demo users, scattered)
  for (let day = 7; day >= 0; day--) {
    ANALYSTS.slice(0, 3).forEach((actor, j) => {
      entries.push({
        id: nextAuditId(),
        actor,
        action: "user.login",
        entityType: "user",
        entityId: actor.id,
        occurredAt: new Date(Date.now() - day * 86_400_000 - j * 1_800_000).toISOString(),
        ip: ipFor(actor.id),
      });
    });
  }

  // Alert assignments — one entry per alert that's been picked up
  alerts
    .filter((a) => a.assignedTo)
    .forEach((alert) => {
      const actor = ANALYSTS.find((a) => a.id === alert.assignedTo!.id) ?? ANALYSTS[0];
      entries.push({
        id: nextAuditId(),
        actor,
        action: "alert.assign",
        entityType: "alert",
        entityId: alert.id,
        before: { assignedTo: null, status: "open" },
        after: { assignedTo: alert.assignedTo!.id, status: alert.status },
        occurredAt: new Date(new Date(alert.createdAt).getTime() + 5 * 60_000).toISOString(),
        ip: ipFor(actor.id),
      });
    });

  // Alert resolutions — one entry per resolved alert
  alerts
    .filter((a) => a.status === "resolved" && a.resolvedAt)
    .forEach((alert) => {
      const actor = ANALYSTS.find((a) => a.id === alert.assignedTo?.id) ?? ANALYSTS[0];
      entries.push({
        id: nextAuditId(),
        actor,
        action: "alert.resolve",
        entityType: "alert",
        entityId: alert.id,
        before: { status: "investigating" },
        after: { status: "resolved", resolvedAt: alert.resolvedAt },
        occurredAt: alert.resolvedAt!,
        ip: ipFor(actor.id),
      });
    });

  // Case state transitions — one entry per non-"new" case showing it transitioned
  cases.forEach((c) => {
    if (c.state === "new") return;
    const actor = ANALYSTS.find((a) => a.id === c.assignedTo?.id) ?? ANALYSTS[0];
    const transitionAt = new Date(new Date(c.openedAt).getTime() + 30 * 60_000).toISOString();
    entries.push({
      id: nextAuditId(),
      actor,
      action: "case.transition",
      entityType: "case",
      entityId: c.id,
      before: { state: "new" },
      after: { state: c.state },
      occurredAt: transitionAt,
      ip: ipFor(actor.id),
    });
  });

  // SAR filings
  cases
    .filter((c) => c.sarFiled)
    .forEach((c) => {
      const mlro = ANALYSTS.find((a) => a.id === "u_mlro")!;
      entries.push({
        id: nextAuditId(),
        actor: mlro,
        action: "case.sar_filed",
        entityType: "case",
        entityId: c.id,
        before: { sarFiled: false },
        after: { sarFiled: true, sarReference: `SAR-2026-04-${String(parseInt(c.id.replace(/\D/g, ""), 10) + 1500).slice(-4)}` },
        occurredAt: new Date(new Date(c.openedAt).getTime() + 18 * 3_600_000).toISOString(),
        ip: ipFor(mlro.id),
      });
    });

  // KYC approvals — for customers approved
  customers
    .filter((c) => c.kycStatus === "approved")
    .slice(0, 12)
    .forEach((c, i) => {
      const investigator = ANALYSTS.find((a) => a.id === "u_investigator")!;
      entries.push({
        id: nextAuditId(),
        actor: investigator,
        action: "kyc.approve",
        entityType: "customer",
        entityId: c.id,
        before: { kycStatus: "in_review" },
        after: { kycStatus: "approved" },
        occurredAt: new Date(new Date(c.createdAt).getTime() + 2 * 86_400_000 + i * 3600_000).toISOString(),
        ip: ipFor(investigator.id),
      });
    });

  // Sort newest first — matches what the UI expects
  entries.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
  return entries;
}

/**
 * Append a new audit entry. Used by action handlers when mutations fire at runtime.
 */
export function makeAuditEntry(
  entry: Omit<AuditEntry, "id" | "occurredAt"> & { occurredAt?: string }
): AuditEntry {
  return {
    id: nextAuditId(),
    occurredAt: entry.occurredAt ?? new Date().toISOString(),
    ...entry,
  };
}
