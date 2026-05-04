"use client";

import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { invalidateAfter } from "@/lib/query/invalidation";
import { alertsService } from "../services/alerts.service";
import type {
  AlertFilters,
  AssignAlertPayload,
  EscalateAlertPayload,
  ResolveAlertPayload,
} from "../types";
import type { Alert, Paginated } from "@/types";

/**
 * Centralized query keys — never inline strings.
 * Invalidating `alertKeys.all` busts every alerts query in one call.
 */
export const alertKeys = {
  all: ["alerts"] as const,
  lists: () => [...alertKeys.all, "list"] as const,
  list: (filters: AlertFilters) => [...alertKeys.lists(), filters] as const,
  detail: (id: string) => [...alertKeys.all, "detail", id] as const,
  stats: () => [...alertKeys.all, "stats"] as const,
};

/* --------------------------------- Queries -------------------------------- */

export function useAlerts(filters: AlertFilters) {
  return useQuery({
    queryKey: alertKeys.list(filters),
    queryFn: ({ signal }) => alertsService.list(filters, signal),
    placeholderData: keepPreviousData, // smooth pagination/filtering — no flash
  });
}

export function useAlert(id: string | undefined) {
  return useQuery({
    queryKey: alertKeys.detail(id ?? ""),
    queryFn: ({ signal }) => alertsService.byId(id!, signal),
    enabled: Boolean(id),
  });
}

export function useAlertStats() {
  return useQuery({
    queryKey: alertKeys.stats(),
    queryFn: ({ signal }) => alertsService.stats(signal),
    staleTime: 15_000,
  });
}

/* -------------------------------- Mutations ------------------------------- */

export function useAssignAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: AssignAlertPayload) => alertsService.assign(payload),
    onMutate: async ({ alertId, assigneeId }) => {
      await qc.cancelQueries({ queryKey: alertKeys.detail(alertId) });
      const prev = qc.getQueryData<Alert>(alertKeys.detail(alertId));
      if (prev) {
        qc.setQueryData<Alert>(alertKeys.detail(alertId), {
          ...prev,
          assignedTo: { id: assigneeId, name: "You" },
          status: "investigating",
        });
      }
      // Also patch any currently-rendered list
      qc.setQueriesData<Paginated<Alert>>({ queryKey: alertKeys.lists() }, (old) =>
        old
          ? {
              ...old,
              items: old.items.map((a) =>
                a.id === alertId
                  ? { ...a, assignedTo: { id: assigneeId, name: "You" }, status: "investigating" }
                  : a
              ),
            }
          : old
      );
      return { prev };
    },
    onError: (_err, vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(alertKeys.detail(vars.alertId), ctx.prev);
      toast.error("Couldn't assign alert. Try again.");
    },
    onSuccess: () => toast.success("Alert assigned to you"),
    onSettled: () => invalidateAfter(qc, "alert.assign"),
  });
}

export function useResolveAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ResolveAlertPayload) => alertsService.resolve(payload),
    onSuccess: (alert) => {
      toast.success(
        alert.status === "dismissed" ? "Alert dismissed as false positive" : "Alert resolved"
      );
      invalidateAfter(qc, "alert.resolve");
    },
    onError: () => toast.error("Couldn't resolve alert. Try again."),
  });
}

export function useEscalateAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: EscalateAlertPayload) => alertsService.escalate(payload),
    onSuccess: (alert) => {
      toast.success(
        alert.caseId ? `Escalated to case ${alert.caseId}` : "Alert escalated"
      );
      invalidateAfter(qc, "alert.escalate");
    },
    onError: () => toast.error("Couldn't escalate alert. Try again."),
  });
}
