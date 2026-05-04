import { create } from "zustand";
import type { AlertFilters } from "../types";

interface AlertsWorkbenchState {
  filters: AlertFilters;
  selectedIds: Set<string>;
  setFilter: <K extends keyof AlertFilters>(key: K, value: AlertFilters[K]) => void;
  resetFilters: () => void;
  toggleSelection: (id: string) => void;
  clearSelection: () => void;
  selectAll: (ids: string[]) => void;
}

const DEFAULTS: AlertFilters = {
  page: 1,
  pageSize: 25,
  sortBy: "createdAt",
  sortDir: "desc",
};

export const useAlertsWorkbench = create<AlertsWorkbenchState>((set) => ({
  filters: DEFAULTS,
  selectedIds: new Set(),
  setFilter: (key, value) =>
    set((s) => ({
      filters: { ...s.filters, [key]: value, page: 1 },
      selectedIds: new Set(),
    })),
  resetFilters: () => set({ filters: DEFAULTS, selectedIds: new Set() }),
  toggleSelection: (id) =>
    set((s) => {
      const next = new Set(s.selectedIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { selectedIds: next };
    }),
  clearSelection: () => set({ selectedIds: new Set() }),
  selectAll: (ids) => set({ selectedIds: new Set(ids) }),
}));
