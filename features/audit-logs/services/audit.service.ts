import { api } from "@/lib/api/client";
import { isMock, mockDelay } from "@/lib/mock";
import type { AuditEntry, Paginated } from "@/types";
import { MOCK_AUDIT } from "./audit.mock";
import type { AuditFilters } from "../types";

export const auditService = {
  async list(filters: AuditFilters = {}, signal?: AbortSignal): Promise<Paginated<AuditEntry>> {
    if (isMock()) {
      await mockDelay();
      return mockListAudit(filters);
    }
    const { data } = await api.get<Paginated<AuditEntry>>("/audit-logs", { params: filters, signal });
    return data;
  },
};

function mockListAudit(filters: AuditFilters): Paginated<AuditEntry> {
  const { search, actorId, action, entityType, page = 1, pageSize = 50 } = filters;

  let items = [...MOCK_AUDIT];

  if (actorId) items = items.filter((a) => a.actor.id === actorId);
  if (action?.length) items = items.filter((a) => action.includes(a.action));
  if (entityType?.length) items = items.filter((a) => entityType.includes(a.entityType));
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (a) =>
        a.action.toLowerCase().includes(q) ||
        a.entityId.toLowerCase().includes(q) ||
        a.actor.name.toLowerCase().includes(q)
    );
  }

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
