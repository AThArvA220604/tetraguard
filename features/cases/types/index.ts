import type { Case, CasePriority, CaseState, PageRequest, UUID } from "@/types";

export type { Case, CasePriority, CaseState };

export interface CaseFilters extends PageRequest {
  state?: CaseState[];
  priority?: CasePriority[];
  assignedToMe?: boolean;
  search?: string;
}

export interface TransitionCasePayload {
  caseId: UUID;
  to: CaseState;
  note?: string;
}

export interface CreateCasePayload {
  customerId: UUID;
  alertIds: UUID[];
  priority: CasePriority;
  title: string;
}

export interface CaseTimelineEntry {
  id: UUID;
  ts: string;
  kind: "created" | "transition" | "comment" | "alert_linked" | "evidence_added" | "sar_filed";
  actor: { id: UUID; name: string; role: string };
  detail: string;
  metadata?: Record<string, unknown>;
}
