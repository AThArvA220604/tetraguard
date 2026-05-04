import type { AuditEntry, PageRequest } from "@/types";

export type { AuditEntry };

export interface AuditFilters extends PageRequest {
  search?: string;
  actorId?: string;
  action?: string[];
  entityType?: AuditEntry["entityType"][];
  from?: string;
  to?: string;
}
