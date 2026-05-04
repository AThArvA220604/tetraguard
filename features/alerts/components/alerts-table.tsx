"use client";

import { useMemo } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpDown, AlertOctagon } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/format";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { SkeletonRow } from "@/components/states/skeleton";
import { useAlerts } from "../hooks/use-alerts";
import { useAlertsWorkbench } from "../store/alerts-workbench.store";
import { SeverityBadge } from "./severity-badge";
import { AlertStatusPill } from "./alert-status-pill";

export function AlertsTable() {
  const filters = useAlertsWorkbench((s) => s.filters);
  const selectedIds = useAlertsWorkbench((s) => s.selectedIds);
  const toggleSelection = useAlertsWorkbench((s) => s.toggleSelection);
  const selectAll = useAlertsWorkbench((s) => s.selectAll);
  const clearSelection = useAlertsWorkbench((s) => s.clearSelection);
  const setFilter = useAlertsWorkbench((s) => s.setFilter);

  const { data, isLoading, isError, refetch, isFetching } = useAlerts(filters);

  const items = data?.items ?? [];
  const allSelected = useMemo(
    () => items.length > 0 && items.every((a) => selectedIds.has(a.id)),
    [items, selectedIds]
  );

  const toggleSort = (col: "createdAt" | "severity" | "customerName") => {
    if (filters.sortBy === col) {
      setFilter("sortDir", filters.sortDir === "asc" ? "desc" : "asc");
    } else {
      setFilter("sortBy", col);
      setFilter("sortDir", "desc");
    }
  };

  if (isError) {
    return (
      <div className="rounded-xl border border-border-subtle bg-surface">
        <ErrorState onRetry={() => refetch()} />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border-subtle bg-surface overflow-hidden">
      {/* Header row */}
      <div className="grid grid-cols-[40px_120px_1fr_140px_140px_120px_100px] gap-4 px-4 py-3 border-b border-border-subtle bg-subtle/40 text-xs font-medium text-fg-muted uppercase tracking-wide">
        <div className="flex items-center">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={() =>
              allSelected ? clearSelection() : selectAll(items.map((a) => a.id))
            }
            className="h-4 w-4 rounded border-border accent-brand-500"
            aria-label="Select all"
          />
        </div>
        <SortableHeader
          label="Severity"
          col="severity"
          activeCol={filters.sortBy}
          dir={filters.sortDir}
          onClick={toggleSort}
        />
        <button
          onClick={() => toggleSort("customerName")}
          className="text-left hover:text-fg transition-colors flex items-center gap-1"
        >
          Alert
          <ArrowUpDown className="h-3 w-3 opacity-40" />
        </button>
        <div>Status</div>
        <div>Assignee</div>
        <SortableHeader
          label="Age"
          col="createdAt"
          activeCol={filters.sortBy}
          dir={filters.sortDir}
          onClick={toggleSort}
        />
        <div className="text-right">Evidence</div>
      </div>

      {/* Body */}
      {isLoading ? (
        <div>
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonRow key={i} cols={6} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={AlertOctagon}
          title="No alerts match your filters"
          description="Try clearing filters or expanding the date range. Critical alerts will surface here as they fire."
        />
      ) : (
        <ol className={cn("divide-y divide-border-subtle", isFetching && "opacity-70 transition-opacity")}>
          <AnimatePresence initial={false}>
            {items.map((alert, idx) => {
              const selected = selectedIds.has(alert.id);
              return (
                <motion.li
                  key={alert.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, delay: Math.min(idx * 0.012, 0.15) }}
                  className={cn(
                    "group grid grid-cols-[40px_120px_1fr_140px_140px_120px_100px] gap-4 px-4 py-3 items-center hover:bg-subtle/60 transition-colors",
                    selected && "bg-brand-50/40 dark:bg-brand-50/20"
                  )}
                >
                  <div onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleSelection(alert.id)}
                      className="h-4 w-4 rounded border-border accent-brand-500"
                      aria-label={`Select alert ${alert.id}`}
                    />
                  </div>

                  <div>
                    <SeverityBadge
                      severity={alert.severity}
                      pulse={alert.severity === "critical" && alert.status === "open"}
                    />
                  </div>

                  <div className="min-w-0">
                    <Link href={`/alerts/${alert.id}`} className="block group/link">
                      <p className="text-sm font-medium text-fg truncate group-hover/link:text-brand-600 dark:group-hover/link:text-brand-500 transition-colors">
                        {alert.customerName}
                      </p>
                      <p className="text-xs text-fg-muted truncate mt-0.5">{alert.ruleName}</p>
                    </Link>
                  </div>

                  <div>
                    <AlertStatusPill status={alert.status} />
                  </div>

                  <div className="text-sm text-fg-secondary truncate">
                    {alert.assignedTo ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-5 w-5 rounded-full bg-brand-100 text-brand-700 text-[10px] font-medium flex items-center justify-center">
                          {alert.assignedTo.name
                            .split(" ")
                            .map((p) => p[0])
                            .join("")
                            .slice(0, 2)}
                        </span>
                        <span className="truncate">{alert.assignedTo.name}</span>
                      </span>
                    ) : (
                      <span className="text-fg-muted">Unassigned</span>
                    )}
                  </div>

                  <div className="text-sm text-fg-secondary tabular">
                    {formatRelativeTime(alert.createdAt)}
                  </div>

                  <div className="text-right text-sm text-fg-secondary tabular">
                    {alert.evidenceCount}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      )}

      {/* Footer */}
      {data && data.total > 0 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-border-subtle bg-subtle/40 text-xs text-fg-muted">
          <span>
            Showing <span className="text-fg">{items.length}</span> of{" "}
            <span className="text-fg">{data.total}</span> alerts
          </span>
          <Pagination
            page={filters.page ?? 1}
            pageSize={filters.pageSize ?? 25}
            total={data.total}
            onPageChange={(page) => setFilter("page", page)}
          />
        </div>
      )}
    </div>
  );
}

function SortableHeader({
  label,
  col,
  activeCol,
  dir,
  onClick,
}: {
  label: string;
  col: string;
  activeCol?: string;
  dir?: "asc" | "desc";
  onClick: (col: any) => void;
}) {
  const active = activeCol === col;
  return (
    <button
      onClick={() => onClick(col)}
      className={cn(
        "text-left hover:text-fg transition-colors flex items-center gap-1",
        active && "text-fg"
      )}
    >
      {label}
      <ArrowUpDown className={cn("h-3 w-3", active ? "opacity-100" : "opacity-40")} />
      {active && <span className="ml-0.5">{dir === "asc" ? "↑" : "↓"}</span>}
    </button>
  );
}

function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex items-center gap-1">
      <button
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page <= 1}
        className="px-2 py-1 rounded hover:bg-subtle disabled:opacity-30 disabled:cursor-not-allowed"
      >
        Previous
      </button>
      <span className="px-2 tabular">
        {page} / {totalPages}
      </span>
      <button
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={page >= totalPages}
        className="px-2 py-1 rounded hover:bg-subtle disabled:opacity-30 disabled:cursor-not-allowed"
      >
        Next
      </button>
    </div>
  );
}
