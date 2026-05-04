import { create } from "zustand";
import type { TransactionFilters } from "../types";

interface TransactionsWorkbenchState {
  filters: TransactionFilters;
  setFilter: <K extends keyof TransactionFilters>(key: K, value: TransactionFilters[K]) => void;
  resetFilters: () => void;
}

const DEFAULTS: TransactionFilters = {
  page: 1,
  pageSize: 50,
  sortBy: "occurredAt",
  sortDir: "desc",
};

export const useTransactionsWorkbench = create<TransactionsWorkbenchState>((set) => ({
  filters: DEFAULTS,
  setFilter: (key, value) =>
    set((s) => ({ filters: { ...s.filters, [key]: value, page: 1 } })),
  resetFilters: () => set({ filters: DEFAULTS }),
}));
