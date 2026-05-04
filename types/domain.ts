import type { ISO8601, Money, RiskBand, Severity, UUID } from "./common";

/* ----------------------------- Customer ----------------------------- */

export type KycStatus = "pending" | "in_review" | "approved" | "rejected" | "expired";
export type CustomerType = "individual" | "business";

export interface Customer {
  id: UUID;
  externalId: string;
  type: CustomerType;
  legalName: string;
  countryCode: string;     // ISO 3166-1 alpha-2
  dateOfBirth?: ISO8601;
  incorporationDate?: ISO8601;
  kycStatus: KycStatus;
  pepStatus: boolean;
  sanctionsHit: boolean;
  currentRiskScore: number;     // 0–100
  currentRiskBand: RiskBand;
  createdAt: ISO8601;
  updatedAt: ISO8601;
}

/* ---------------------------- Transaction --------------------------- */

export type TxChannel = "wire" | "ach" | "card" | "crypto" | "cash" | "internal";
export type TxType = "credit" | "debit" | "transfer";
export type TxStatus = "cleared" | "flagged" | "blocked" | "reviewing";

export interface Transaction {
  id: UUID;
  customerId: UUID;
  counterpartyName?: string;
  counterpartyId?: UUID;
  amount: Money;
  amountUsd: number;             // normalized for sorting/aggregation
  channel: TxChannel;
  type: TxType;
  status: TxStatus;
  riskScore: number;
  occurredAt: ISO8601;
  originCountry?: string;
  destinationCountry?: string;
  flaggedReason?: string;
}

/* ------------------------------ Alert ------------------------------- */

export type AlertStatus = "open" | "investigating" | "escalated" | "resolved" | "dismissed";

export interface Alert {
  id: UUID;
  customerId: UUID;
  customerName: string;          // denormalized for list view
  transactionId?: UUID;
  ruleId: string;
  ruleName: string;
  severity: Severity;
  status: AlertStatus;
  title: string;
  description: string;
  assignedTo?: { id: UUID; name: string };
  caseId?: UUID;
  evidenceCount: number;
  createdAt: ISO8601;
  resolvedAt?: ISO8601;
}

/* ------------------------------- Case ------------------------------- */

export type CaseState = "new" | "investigating" | "escalated" | "pending_review" | "resolved" | "closed";
export type CasePriority = "low" | "medium" | "high" | "urgent";

export interface Case {
  id: UUID;
  caseNumber: string;            // human-readable: "CASE-2026-04123"
  customerId: UUID;
  customerName: string;
  state: CaseState;
  priority: CasePriority;
  assignedTo?: { id: UUID; name: string };
  alertIds: UUID[];
  openedAt: ISO8601;
  closedAt?: ISO8601;
  resolution?: string;
  sarFiled?: boolean;
}

/* --------------------------- Risk Score ----------------------------- */

export interface RiskScore {
  id: UUID;
  customerId: UUID;
  score: number;                 // 0–100
  band: RiskBand;
  modelVersion: string;
  features: Array<{
    name: string;
    contribution: number;        // SHAP-style, can be negative
    value: string | number;
  }>;
  computedAt: ISO8601;
}

/* ---------------------------- AI Insight ---------------------------- */

export interface AiInsight {
  id: UUID;
  severity: Severity;
  headline: string;
  confidence: number;            // 0–100
  evidenceCount: number;
  reasons: Array<{
    id: string;
    feature: string;
    explanation: string;
    weight: number;
  }>;
  relatedEntityIds: UUID[];
  createdAt: ISO8601;
}

/* ---------------------------- Audit Log ----------------------------- */

export interface AuditEntry {
  id: UUID;
  actor: { id: UUID; name: string; role: string };
  action: string;                 // e.g. "case.transition", "alert.assign"
  entityType: "alert" | "case" | "customer" | "transaction" | "rule" | "user";
  entityId: UUID;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  occurredAt: ISO8601;
  ip?: string;
}
