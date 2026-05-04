import { api } from "@/lib/api/client";
import { isMock, mockDelay } from "@/lib/mock";
import { transitionCase, openCaseFromAlert } from "@/lib/seed/actions";
import { seedQueries } from "@/lib/seed";
import type { Case, Paginated } from "@/types";
import { MOCK_CASES, buildMockCaseTimeline } from "./cases.mock";
import type { CaseFilters, TransitionCasePayload, CreateCasePayload, CaseTimelineEntry } from "../types";

export const casesService = {
  async list(filters: CaseFilters = {}, signal?: AbortSignal): Promise<Paginated<Case>> {
    if (isMock()) {
      await mockDelay();
      return mockListCases(filters);
    }
    const { data } = await api.get<Paginated<Case>>("/cases", { params: filters, signal });
    return data;
  },

  async byId(id: string, signal?: AbortSignal): Promise<Case> {
    if (isMock()) {
      await mockDelay(150, 300);
      const c = MOCK_CASES.find((x) => x.id === id);
      if (!c) throw new Error("Case not found");
      return c;
    }
    const { data } = await api.get<Case>(`/cases/${id}`, { signal });
    return data;
  },

  async timeline(id: string, signal?: AbortSignal): Promise<CaseTimelineEntry[]> {
    if (isMock()) {
      await mockDelay(120, 250);
      const c = MOCK_CASES.find((x) => x.id === id);
      if (!c) throw new Error("Case not found");
      return buildMockCaseTimeline(c);
    }
    const { data } = await api.get<CaseTimelineEntry[]>(`/cases/${id}/timeline`, { signal });
    return data;
  },

  async transition({ caseId, to }: TransitionCasePayload): Promise<Case> {
    if (isMock()) {
      await mockDelay(300, 600);
      // Cascading: transitions linked alerts + writes audit
      return transitionCase({ caseId, to });
    }
    const { data } = await api.patch<Case>(`/cases/${caseId}/transition`, { to });
    return data;
  },

  async create(payload: CreateCasePayload): Promise<Case> {
    if (isMock()) {
      await mockDelay(300, 600);
      // Use the first linked alert as the spawn point — most realistic path:
      // user clicks "Open case from alert" rather than creating ex nihilo
      if (payload.alertIds.length > 0) {
        return openCaseFromAlert({ alertId: payload.alertIds[0], priority: payload.priority });
      }
      // Fallback: minimal new case (rarely used in flows we ship)
      throw new Error("Cases must be opened from an alert");
    }
    const { data } = await api.post<Case>("/cases", payload);
    return data;
  },
};

function mockListCases(filters: CaseFilters): Paginated<Case> {
  const { state, priority, assignedToMe, search, page = 1, pageSize = 25, sortBy = "openedAt", sortDir = "desc" } = filters;
  let items = [...MOCK_CASES];

  if (state?.length) items = items.filter((c) => state.includes(c.state));
  if (priority?.length) items = items.filter((c) => priority.includes(c.priority));
  if (assignedToMe) items = items.filter((c) => c.assignedTo?.id === "u_01");
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (c) =>
        c.caseNumber.toLowerCase().includes(q) ||
        c.customerName.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
    );
  }

  const PRIORITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 } as const;
  items.sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    if (sortBy === "priority") return (PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]) * dir;
    if (sortBy === "openedAt")
      return (new Date(a.openedAt).getTime() - new Date(b.openedAt).getTime()) * dir;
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
