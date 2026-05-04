import { api } from "@/lib/api/client";
import { isMock, mockDelay } from "@/lib/mock";
import { SEVERITY_ORDER } from "@/lib/risk";
import type { Alert, Paginated } from "@/types";
import { MOCK_ALERTS } from "./alerts.mock";
import { assignAlert as doAssign, updateAlertStatus, openCaseFromAlert } from "@/lib/seed/actions";
import type {
  AlertFilters,
  AssignAlertPayload,
  EscalateAlertPayload,
  ResolveAlertPayload,
} from "../types";

/**
 * The ONLY layer that knows about HTTP for alerts.
 * Components never import this directly — they go through hooks.
 */
export const alertsService = {
  /* ----------------------------- Queries ----------------------------- */

  async list(filters: AlertFilters = {}, signal?: AbortSignal): Promise<Paginated<Alert>> {
    if (isMock()) {
      await mockDelay();
      return mockListAlerts(filters);
    }
    const { data } = await api.get<Paginated<Alert>>("/alerts", { params: filters, signal });
    return data;
  },

  async byId(id: string, signal?: AbortSignal): Promise<Alert> {
    if (isMock()) {
      await mockDelay(150, 350);
      const alert = MOCK_ALERTS.find((a) => a.id === id);
      if (!alert) throw new Error("Alert not found");
      return alert;
    }
    const { data } = await api.get<Alert>(`/alerts/${id}`, { signal });
    return data;
  },

  async stats(signal?: AbortSignal): Promise<{
    open: number;
    investigating: number;
    escalated: number;
    critical: number;
  }> {
    if (isMock()) {
      await mockDelay(100, 200);
      return {
        open: MOCK_ALERTS.filter((a) => a.status === "open").length,
        investigating: MOCK_ALERTS.filter((a) => a.status === "investigating").length,
        escalated: MOCK_ALERTS.filter((a) => a.status === "escalated").length,
        critical: MOCK_ALERTS.filter((a) => a.severity === "critical" && a.status !== "resolved" && a.status !== "dismissed").length,
      };
    }
    const { data } = await api.get("/alerts/stats", { signal });
    return data;
  },

  /* ---------------------------- Mutations ---------------------------- */

  async assign({ alertId, assigneeId }: AssignAlertPayload): Promise<Alert> {
    if (isMock()) {
      await mockDelay(300, 600);
      // Cascading mutation: writes audit + updates status if needed
      return doAssign({ alertId, assigneeId, assigneeName: "You" });
    }
    const { data } = await api.patch<Alert>(`/alerts/${alertId}/assign`, { assigneeId });
    return data;
  },

  async resolve({ alertId, outcome }: ResolveAlertPayload): Promise<Alert> {
    if (isMock()) {
      await mockDelay(300, 600);
      return updateAlertStatus({
        alertId,
        status: outcome === "false_positive" ? "dismissed" : "resolved",
      });
    }
    const { data } = await api.post<Alert>(`/alerts/${alertId}/resolve`, { outcome });
    return data;
  },

  async escalate({ alertId }: EscalateAlertPayload): Promise<Alert> {
    if (isMock()) {
      await mockDelay(300, 600);
      // Escalating an alert opens a case for it (or returns the existing one)
      // and updates the alert's status. The action handler does both.
      const alert = MOCK_ALERTS.find((a) => a.id === alertId);
      if (!alert) throw new Error("Alert not found");
      if (!alert.caseId) {
        openCaseFromAlert({ alertId, priority: alert.severity === "critical" ? "urgent" : "high" });
      }
      return updateAlertStatus({ alertId, status: "escalated" });
    }
    const { data } = await api.post<Alert>(`/alerts/${alertId}/escalate`, {});
    return data;
  },
};

/* ----------------------- Mock list implementation ---------------------- */

function mockListAlerts(filters: AlertFilters): Paginated<Alert> {
  const { status, severity, assignedToMe, search, page = 1, pageSize = 25, sortBy = "createdAt", sortDir = "desc" } = filters;

  let items = [...MOCK_ALERTS];

  if (status?.length) items = items.filter((a) => status.includes(a.status));
  if (severity?.length) items = items.filter((a) => severity.includes(a.severity));
  if (assignedToMe) items = items.filter((a) => a.assignedTo?.id === "u_01"); // mock current user
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (a) =>
        a.customerName.toLowerCase().includes(q) ||
        a.title.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q)
    );
  }

  // Sort
  items.sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    if (sortBy === "severity") return (SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]) * dir;
    if (sortBy === "createdAt") return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
    if (sortBy === "customerName") return a.customerName.localeCompare(b.customerName) * dir;
    return 0;
  });

  const total = items.length;
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    hasMore: start + pageSize < total,
  };
}
