import type { CaseState, UserRole } from "@/types";
import { hasPermission, type Permission } from "@/lib/auth/rbac";

export const CASE_STATES: CaseState[] = [
  "new",
  "investigating",
  "escalated",
  "pending_review",
  "resolved",
  "closed",
];

export const CASE_STATE_LABELS: Record<CaseState, string> = {
  new: "New",
  investigating: "Investigating",
  escalated: "Escalated",
  pending_review: "Pending review",
  resolved: "Resolved",
  closed: "Closed",
};

export interface Transition {
  to: CaseState;
  label: string;
  perm: Permission;
  variant?: "default" | "primary" | "destructive";
  destructive?: boolean;
}

/**
 * The transition matrix. Single source of truth for what's allowed.
 * Backend MUST enforce the same matrix — UI gating is UX, not security.
 */
export const TRANSITIONS: Record<CaseState, Transition[]> = {
  new: [
    { to: "investigating", label: "Start investigation", perm: "cases.create", variant: "primary" },
    { to: "closed", label: "Dismiss", perm: "cases.close" },
  ],
  investigating: [
    { to: "escalated", label: "Escalate to MLRO", perm: "cases.escalate", variant: "primary" },
    { to: "resolved", label: "Mark resolved", perm: "cases.create" },
  ],
  escalated: [
    { to: "pending_review", label: "File SAR", perm: "cases.file_sar", variant: "primary" },
    { to: "investigating", label: "Return to investigator", perm: "cases.escalate" },
  ],
  pending_review: [
    { to: "closed", label: "Close case", perm: "cases.close", variant: "primary" },
    { to: "investigating", label: "Reopen", perm: "cases.close" },
  ],
  resolved: [
    { to: "closed", label: "Close case", perm: "cases.close", variant: "primary" },
    { to: "investigating", label: "Reopen", perm: "cases.create" },
  ],
  closed: [
    { to: "investigating", label: "Reopen", perm: "cases.close" },
  ],
};

export function allowedTransitions(state: CaseState, roles: UserRole[] | undefined): Transition[] {
  return TRANSITIONS[state].filter((t) => hasPermission(roles, t.perm));
}

/** Visual order in the Kanban-style state strip */
export function stateProgressIndex(state: CaseState): number {
  return CASE_STATES.indexOf(state);
}
