"use client";

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { auditService } from "../services/audit.service";
import type { AuditFilters } from "../types";

export const auditKeys = {
  all: ["audit"] as const,
  list: (f: AuditFilters) => [...auditKeys.all, "list", f] as const,
};

export function useAuditLog(filters: AuditFilters) {
  return useQuery({
    queryKey: auditKeys.list(filters),
    queryFn: ({ signal }) => auditService.list(filters, signal),
    placeholderData: keepPreviousData,
  });
}
