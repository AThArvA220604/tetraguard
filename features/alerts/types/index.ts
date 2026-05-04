import type { Alert, AlertStatus, PageRequest, Severity, UUID } from "@/types";

export type { Alert, AlertStatus };

export interface AlertFilters extends PageRequest {
  status?: AlertStatus[];
  severity?: Severity[];
  assignedToMe?: boolean;
  search?: string;
  from?: string;
  to?: string;
}

export interface AssignAlertPayload {
  alertId: UUID;
  assigneeId: UUID;
}

export interface ResolveAlertPayload {
  alertId: UUID;
  resolution: string;
  outcome: "false_positive" | "confirmed_no_action" | "escalated";
}

export interface EscalateAlertPayload {
  alertId: UUID;
  reason: string;
  caseId?: UUID;
}
