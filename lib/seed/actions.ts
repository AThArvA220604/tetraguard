import type { Alert, AlertStatus, AuditEntry, Case, CaseState, Customer, KycStatus, Transaction, TxStatus } from "@/types";
import { scoreTransaction, type RuleHit } from "@/lib/aml/rule-engine";
import { SEED, seedQueries } from "./index";
import { makeAuditEntry } from "./audit.seed";
import { publishEvent } from "@/lib/realtime/event-bus";
import type { SeededCustomer } from "./customers.seed";

/**
 * The cascading mutation layer.
 *
 * Every action that changes state goes through here. The job of this layer is
 * to make sure ALL downstream effects fire — not just the directly mutated
 * entity. Specifically:
 *
 *   - When a tx is flagged → alert is created (or updated) + audit entry written
 *   - When a case transitions → linked alerts update + audit entry written
 *   - When KYC is approved → customer record updates + audit entry written
 *
 * The services in features/* call into these functions instead of doing
 * ad-hoc array mutations. That gives us one place to enforce the workflow.
 *
 * NOTE: The "current actor" is hardcoded for now. In a full system, services
 * would pass the user from the JWT session. We pass it through every call so
 * the wiring is ready when we add that.
 */

export interface ActionActor {
  id: string;
  name: string;
  role: string;
}

const SYSTEM_ACTOR: ActionActor = { id: "sys", name: "System", role: "system" };
// In mock mode, mutations are made by "the current user". We default to the
// admin so audit log shows a real actor; production would inject from session.
const DEFAULT_ACTOR: ActionActor = { id: "u_admin", name: "Atharva Patel", role: "admin" };

function pushAudit(entry: Omit<AuditEntry, "id" | "occurredAt">) {
  SEED.audit.unshift(makeAuditEntry(entry));
}

// ============================== Transaction ==============================

export interface FlagTransactionArgs {
  transactionId: string;
  reason: string;
  actor?: ActionActor;
}

/**
 * Flag a transaction. Cascades:
 *   1. Tx status → "flagged", flaggedReason set
 *   2. If no alert exists for this tx, generate one and add to SEED.alerts
 *   3. Customer's currentRiskScore re-evaluated (recompute band)
 *   4. Audit entry written
 */
export function flagTransaction({ transactionId, reason, actor = DEFAULT_ACTOR }: FlagTransactionArgs): Transaction {
  const tx = SEED.transactions.find((t) => t.id === transactionId);
  if (!tx) throw new Error(`Transaction ${transactionId} not found`);

  const before = { status: tx.status, flaggedReason: tx.flaggedReason };

  // Update tx
  tx.status = "flagged";
  tx.flaggedReason = reason;
  if (tx.riskScore < 50) tx.riskScore = 50;     // bump score so list view sorts correctly

  // Cascade 1: ensure an alert exists for this tx
  const existing = SEED.alerts.find((a) => a.transactionId === transactionId);
  if (!existing) {
    const customer = seedQueries.customerById(tx.customerId);
    if (customer) {
      const alertId = `alt_${String(SEED.alerts.length + 1).padStart(5, "0")}`;
      SEED.alerts.unshift({
        id: alertId,
        customerId: tx.customerId,
        customerName: customer.legalName,
        transactionId: tx.id,
        ruleId: "MANUAL-001",
        ruleName: "Manually flagged by analyst",
        severity: "high",
        status: "open",
        title: `Manual flag: ${customer.legalName}`,
        description: reason,
        evidenceCount: 1,
        createdAt: new Date().toISOString(),
      });
    }
  }

  // Cascade 2: bump customer risk band if needed
  recomputeCustomerRisk(tx.customerId);

  // Cascade 3: audit
  pushAudit({
    actor,
    action: "transaction.flag",
    entityType: "transaction",
    entityId: tx.id,
    before,
    after: { status: tx.status, flaggedReason: tx.flaggedReason },
  });

  // Cascade 4: real-time event (drives SSE → dashboard refresh + tx detail update)
  publishEvent({
    type: "transaction.scored",
    payload: {
      transactionId: tx.id,
      finalScore: tx.riskScore,
      status: tx.status,
      mlAvailable: false,
      triggeredBy: actor.id,
    },
  });
  // If we just created a new alert, fan that out too
  const newAlert = SEED.alerts.find((a) => a.transactionId === transactionId && a.ruleId.startsWith("MANUAL"));
  if (newAlert) {
    publishEvent({
      type: "alert.created",
      payload: { alertId: newAlert.id, customerId: newAlert.customerId, severity: newAlert.severity },
    });
  }

  return tx;
}

export interface BlockTransactionArgs {
  transactionId: string;
  reason: string;
  actor?: ActionActor;
}

/**
 * Block a transaction. Same cascade pattern as flag, with status=blocked
 * and severity bumped to critical on the auto-generated alert.
 */
export function blockTransaction({ transactionId, reason, actor = DEFAULT_ACTOR }: BlockTransactionArgs): Transaction {
  const tx = SEED.transactions.find((t) => t.id === transactionId);
  if (!tx) throw new Error(`Transaction ${transactionId} not found`);

  const before = { status: tx.status };

  tx.status = "blocked";
  tx.flaggedReason = reason;
  tx.riskScore = Math.max(80, tx.riskScore);

  // Promote existing alert to critical, or create one
  const existing = SEED.alerts.find((a) => a.transactionId === transactionId);
  if (existing) {
    existing.severity = "critical";
    existing.status = "escalated";
  } else {
    const customer = seedQueries.customerById(tx.customerId);
    if (customer) {
      const alertId = `alt_${String(SEED.alerts.length + 1).padStart(5, "0")}`;
      SEED.alerts.unshift({
        id: alertId,
        customerId: tx.customerId,
        customerName: customer.legalName,
        transactionId: tx.id,
        ruleId: "MANUAL-002",
        ruleName: "Transaction blocked",
        severity: "critical",
        status: "escalated",
        title: `Blocked: ${customer.legalName}`,
        description: reason,
        evidenceCount: 1,
        createdAt: new Date().toISOString(),
      });
    }
  }

  recomputeCustomerRisk(tx.customerId);

  pushAudit({
    actor,
    action: "transaction.block",
    entityType: "transaction",
    entityId: tx.id,
    before,
    after: { status: tx.status, flaggedReason: tx.flaggedReason },
  });

  return tx;
}

// ============================== Alert ==============================

export interface AssignAlertArgs {
  alertId: string;
  assigneeId: string;
  assigneeName: string;
  actor?: ActionActor;
}

export function assignAlert({ alertId, assigneeId, assigneeName, actor = DEFAULT_ACTOR }: AssignAlertArgs): Alert {
  const alert = SEED.alerts.find((a) => a.id === alertId);
  if (!alert) throw new Error(`Alert ${alertId} not found`);

  const before = { assignedTo: alert.assignedTo?.id ?? null, status: alert.status };
  alert.assignedTo = { id: assigneeId, name: assigneeName };
  if (alert.status === "open") alert.status = "investigating";

  pushAudit({
    actor,
    action: "alert.assign",
    entityType: "alert",
    entityId: alert.id,
    before,
    after: { assignedTo: alert.assignedTo.id, status: alert.status },
  });

  return alert;
}

export interface UpdateAlertStatusArgs {
  alertId: string;
  status: AlertStatus;
  actor?: ActionActor;
}

export function updateAlertStatus({ alertId, status, actor = DEFAULT_ACTOR }: UpdateAlertStatusArgs): Alert {
  const alert = SEED.alerts.find((a) => a.id === alertId);
  if (!alert) throw new Error(`Alert ${alertId} not found`);

  const before = { status: alert.status };
  alert.status = status;
  if (status === "resolved" && !alert.resolvedAt) {
    alert.resolvedAt = new Date().toISOString();
  }

  pushAudit({
    actor,
    action: status === "resolved" ? "alert.resolve" : "alert.update",
    entityType: "alert",
    entityId: alert.id,
    before,
    after: { status: alert.status, resolvedAt: alert.resolvedAt },
  });

  return alert;
}

// ============================== Case ==============================

export interface TransitionCaseArgs {
  caseId: string;
  to: CaseState;
  actor?: ActionActor;
}

/**
 * Transition a case. Cascades:
 *   1. Case state → new state, closedAt set if terminal
 *   2. Linked alerts update their status to mirror the case
 *      (escalated case → linked alerts go to escalated, resolved → resolved, etc.)
 *   3. Audit entry written
 */
export function transitionCase({ caseId, to, actor = DEFAULT_ACTOR }: TransitionCaseArgs): Case {
  const c = SEED.cases.find((x) => x.id === caseId);
  if (!c) throw new Error(`Case ${caseId} not found`);

  const before = { state: c.state, closedAt: c.closedAt };
  c.state = to;
  if (to === "closed" || to === "resolved") {
    c.closedAt = new Date().toISOString();
  } else if (to !== "closed" && to !== "resolved") {
    c.closedAt = undefined;
  }

  // Cascade: linked alerts mirror the case state where it makes sense
  const linkedAlerts = SEED.alerts.filter((a) => a.caseId === caseId);
  const alertStatusMirror: Partial<Record<CaseState, AlertStatus>> = {
    investigating: "investigating",
    escalated: "escalated",
    resolved: "resolved",
    closed: "resolved",
  };
  const newAlertStatus = alertStatusMirror[to];
  if (newAlertStatus) {
    linkedAlerts.forEach((alert) => {
      alert.status = newAlertStatus;
      if (newAlertStatus === "resolved" && !alert.resolvedAt) {
        alert.resolvedAt = new Date().toISOString();
      }
    });
  }

  pushAudit({
    actor,
    action: "case.transition",
    entityType: "case",
    entityId: c.id,
    before,
    after: { state: c.state, closedAt: c.closedAt },
  });

  publishEvent({
    type: "case.transitioned",
    payload: { caseId: c.id, from: before.state, to: c.state },
  });

  return c;
}

export interface OpenCaseFromAlertArgs {
  alertId: string;
  priority?: Case["priority"];
  actor?: ActionActor;
}

/**
 * Open a new case from an alert. This is the user-driven path
 * "I see this alert, I want to investigate" → click → land in case detail.
 *
 * Cascades: links the alert to the new case, updates the alert status to
 * investigating, writes audit.
 */
export function openCaseFromAlert({ alertId, priority = "medium", actor = DEFAULT_ACTOR }: OpenCaseFromAlertArgs): Case {
  const alert = SEED.alerts.find((a) => a.id === alertId);
  if (!alert) throw new Error(`Alert ${alertId} not found`);
  if (alert.caseId) {
    const existing = SEED.cases.find((c) => c.id === alert.caseId);
    if (existing) return existing;
  }

  const customer = seedQueries.customerById(alert.customerId);
  const caseNumber = `TG-2026-${String(4100 + SEED.cases.length + 1).padStart(5, "0")}`;
  const newCase: Case = {
    id: `case_${String(SEED.cases.length + 1).padStart(6, "0")}`,
    caseNumber,
    customerId: alert.customerId,
    customerName: customer?.legalName ?? alert.customerName,
    state: "investigating",
    priority,
    assignedTo: alert.assignedTo,
    alertIds: [alert.id],
    openedAt: new Date().toISOString(),
    sarFiled: false,
  };
  SEED.cases.unshift(newCase);

  // Cascade: link the alert to the new case + update its status
  alert.caseId = newCase.id;
  if (alert.status === "open") alert.status = "investigating";

  pushAudit({
    actor,
    action: "case.create",
    entityType: "case",
    entityId: newCase.id,
    after: { state: newCase.state, priority: newCase.priority, fromAlertId: alert.id },
  });

  return newCase;
}

// ============================== KYC ==============================

export interface ApproveKycArgs {
  customerId: string;
  notes?: string;
  actor?: ActionActor;
}

export function approveKyc({ customerId, actor = DEFAULT_ACTOR }: ApproveKycArgs): SeededCustomer {
  const customer = SEED.customers.find((c) => c.id === customerId);
  if (!customer) throw new Error(`Customer ${customerId} not found`);

  const before = { kycStatus: customer.kycStatus };
  customer.kycStatus = "approved";
  customer.updatedAt = new Date().toISOString();

  pushAudit({
    actor,
    action: "kyc.approve",
    entityType: "customer",
    entityId: customer.id,
    before,
    after: { kycStatus: customer.kycStatus },
  });

  return customer;
}

export interface RejectKycArgs {
  customerId: string;
  reason: string;
  actor?: ActionActor;
}

export function rejectKyc({ customerId, reason, actor = DEFAULT_ACTOR }: RejectKycArgs): SeededCustomer {
  const customer = SEED.customers.find((c) => c.id === customerId);
  if (!customer) throw new Error(`Customer ${customerId} not found`);

  const before = { kycStatus: customer.kycStatus };
  customer.kycStatus = "rejected";
  customer.updatedAt = new Date().toISOString();

  pushAudit({
    actor,
    action: "kyc.reject",
    entityType: "customer",
    entityId: customer.id,
    before,
    after: { kycStatus: customer.kycStatus, reason },
  });

  return customer;
}

// ============================== Helpers ==============================

/**
 * Recompute a customer's risk score from their transaction history.
 * Called after any tx mutation that could affect aggregate risk.
 *
 * The simple aggregation: customer score = max(individual tx score) bumped
 * by 5 per non-cleared tx, capped at 100. Production engines use much
 * fancier logic (rolling-window risk decay, etc.) but this is enough for
 * the simulation to feel coherent.
 */
function recomputeCustomerRisk(customerId: string): void {
  const customer = SEED.customers.find((c) => c.id === customerId);
  if (!customer) return;

  const txs = SEED.transactions.filter((t) => t.customerId === customerId);
  if (txs.length === 0) return;

  const maxTxScore = Math.max(...txs.map((t) => t.riskScore), 0);
  const nonCleared = txs.filter((t) => t.status !== "cleared").length;
  const newScore = Math.min(100, Math.round(maxTxScore + nonCleared * 2));

  customer.currentRiskScore = newScore;
  customer.currentRiskBand =
    newScore >= 75 ? "critical" :
    newScore >= 50 ? "high" :
    newScore >= 25 ? "medium" :
                     "low";
}

/**
 * Re-score a single transaction with the rule engine. Used by the
 * "Re-evaluate" button (added in step 3) and by the explanation panel.
 */
export function rescoreTransaction(transactionId: string): RuleHit[] {
  const tx = SEED.transactions.find((t) => t.id === transactionId);
  if (!tx) throw new Error(`Transaction ${transactionId} not found`);
  const customer = seedQueries.customerById(tx.customerId);
  const history = seedQueries.transactionsByCustomerId(tx.customerId);
  const result = scoreTransaction(tx, history, customer ? { sanctionsHit: customer.sanctionsHit, pepStatus: customer.pepStatus } : undefined);
  // Update SEED.scoredByTxId so the explanation panel sees fresh hits
  SEED.scoredByTxId.set(tx.id, result);
  return result.hits;
}
