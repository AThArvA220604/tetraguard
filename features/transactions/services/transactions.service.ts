import { api } from "@/lib/api/client";
import { isMock, mockDelay } from "@/lib/mock";
import { seedQueries } from "@/lib/seed";
import { flagTransaction, blockTransaction } from "@/lib/seed/actions";
import type { Paginated, Transaction } from "@/types";
import { MOCK_TRANSACTIONS, generateMockTimeline } from "./transactions.mock";
import type {
  TransactionFilters,
  FlagTransactionPayload,
  BlockTransactionPayload,
  TransactionTimelineEvent,
} from "../types";

export const transactionsService = {
  async list(filters: TransactionFilters = {}, signal?: AbortSignal): Promise<Paginated<Transaction>> {
    if (isMock()) {
      await mockDelay();
      return mockListTransactions(filters);
    }
    const { data } = await api.get<Paginated<Transaction>>("/transactions", {
      params: filters,
      signal,
    });
    return data;
  },

  async byId(id: string, signal?: AbortSignal): Promise<Transaction> {
    if (isMock()) {
      await mockDelay(150, 300);
      const tx = MOCK_TRANSACTIONS.find((t) => t.id === id);
      if (!tx) throw new Error("Transaction not found");
      return tx;
    }
    const { data } = await api.get<Transaction>(`/transactions/${id}`, { signal });
    return data;
  },

  async timeline(id: string, signal?: AbortSignal): Promise<TransactionTimelineEvent[]> {
    if (isMock()) {
      await mockDelay(120, 250);
      const tx = MOCK_TRANSACTIONS.find((t) => t.id === id);
      if (!tx) throw new Error("Transaction not found");
      return generateMockTimeline(tx);
    }
    const { data } = await api.get<TransactionTimelineEvent[]>(`/transactions/${id}/timeline`, { signal });
    return data;
  },

  async flag({ transactionId, reason }: FlagTransactionPayload): Promise<Transaction> {
    if (isMock()) {
      await mockDelay(300, 600);
      // Cascading: writes audit, generates alert if needed, recomputes customer risk
      return flagTransaction({ transactionId, reason });
    }
    const { data } = await api.post<Transaction>(`/transactions/${transactionId}/flag`, { reason });
    return data;
  },

  async block({ transactionId, reason }: BlockTransactionPayload): Promise<Transaction> {
    if (isMock()) {
      await mockDelay(300, 600);
      return blockTransaction({ transactionId, reason });
    }
    const { data } = await api.post<Transaction>(`/transactions/${transactionId}/block`, { reason });
    return data;
  },
};

function mockListTransactions(filters: TransactionFilters): Paginated<Transaction> {
  const {
    page = 1,
    pageSize = 50,
    sortBy = "occurredAt",
    sortDir = "desc",
    search,
    status,
    channel,
    type,
    minAmountUsd,
    maxAmountUsd,
    flaggedOnly,
    customerId,
  } = filters;

  let items = [...MOCK_TRANSACTIONS];

  if (status?.length) items = items.filter((t) => status.includes(t.status));
  if (channel?.length) items = items.filter((t) => channel.includes(t.channel));
  if (type?.length) items = items.filter((t) => type.includes(t.type));
  if (typeof minAmountUsd === "number") items = items.filter((t) => t.amountUsd >= minAmountUsd);
  if (typeof maxAmountUsd === "number") items = items.filter((t) => t.amountUsd <= maxAmountUsd);
  if (flaggedOnly) items = items.filter((t) => t.status !== "cleared");
  if (customerId) items = items.filter((t) => t.customerId === customerId);
  if (search) {
    const q = search.toLowerCase();
    items = items.filter((t) => {
      const customer = seedQueries.customerById(t.customerId);
      const customerName = customer?.legalName ?? "";
      return (
        t.id.toLowerCase().includes(q) ||
        t.customerId.toLowerCase().includes(q) ||
        customerName.toLowerCase().includes(q) ||
        (t.counterpartyName ?? "").toLowerCase().includes(q)
      );
    });
  }

  items.sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    if (sortBy === "amountUsd") return (a.amountUsd - b.amountUsd) * dir;
    if (sortBy === "riskScore") return (a.riskScore - b.riskScore) * dir;
    if (sortBy === "occurredAt")
      return (new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime()) * dir;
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
