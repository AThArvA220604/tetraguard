"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpDown, ArrowLeftRight, ArrowUpRight, ArrowDownLeft, Repeat } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMoney, formatRelativeTime } from "@/lib/format";
import { seedQueries } from "@/lib/seed";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { SkeletonRow } from "@/components/states/skeleton";
import { useTransactions } from "../hooks/use-transactions";
import { useTransactionsWorkbench } from "../store/transactions-workbench.store";
import { TxStatusPill } from "./tx-status-pill";
import { RiskScoreBar } from "./risk-score-bar";
import type { TxType } from "@/types";

const TYPE_ICONS: Record<TxType, typeof ArrowUpRight> = {
  credit: ArrowDownLeft,
  debit: ArrowUpRight,
  transfer: Repeat,
};

const TYPE_COLORS: Record<TxType, string> = {
  credit: "text-risk-low",
  debit: "text-risk-high",
  transfer: "text-fg-muted",
};

const COLS = "32px 100px 1fr 1fr 100px 130px 110px 100px";

export function TransactionsTable() {
  const filters = useTransactionsWorkbench((s) => s.filters);
  const setFilter = useTransactionsWorkbench((s) => s.setFilter);
  const { data, isLoading, isError, refetch, isFetching } = useTransactions(filters);

  if (isError) {
    return (
      <div className="rounded-xl border border-border-subtle bg-surface">
        <ErrorState onRetry={() => refetch()} />
      </div>
    );
  }

  const items = data?.items ?? [];

  const sort = (col: string) => {
    if (filters.sortBy === col) setFilter("sortDir", filters.sortDir === "asc" ? "desc" : "asc");
    else {
      setFilter("sortBy", col);
      setFilter("sortDir", "desc");
    }
  };

  return (
    <div className="rounded-xl border border-border-subtle bg-surface overflow-hidden">
      <div
        className="grid gap-3 px-4 py-2.5 border-b border-border-subtle bg-subtle/40 text-xs font-medium text-fg-muted uppercase tracking-wide"
        style={{ gridTemplateColumns: COLS }}
      >
        <div></div>
        <div>ID</div>
        <div>Customer</div>
        <div>Counterparty</div>
        <div>Channel</div>
        <SortableTh label="Amount" col="amountUsd" filters={filters} onSort={sort} align="right" />
        <SortableTh label="Risk" col="riskScore" filters={filters} onSort={sort} />
        <SortableTh label="Time" col="occurredAt" filters={filters} onSort={sort} align="right" />
      </div>

      {isLoading ? (
        <div>
          {Array.from({ length: 10 }).map((_, i) => <SkeletonRow key={i} cols={7} />)}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="No transactions match your filters"
          description="Try clearing filters or expanding the date range."
        />
      ) : (
        <ol className={cn("divide-y divide-border-subtle", isFetching && "opacity-70 transition-opacity")}>
          {items.map((tx, idx) => {
            const TypeIcon = TYPE_ICONS[tx.type];
            const customerName = seedQueries.customerById(tx.customerId)?.legalName ?? tx.customerId;
            return (
              <motion.li
                key={tx.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.18, delay: Math.min(idx * 0.008, 0.12) }}
              >
                <Link
                  href={`/transactions/${tx.id}`}
                  className="grid gap-3 px-4 py-2.5 items-center hover:bg-subtle/60 transition-colors group"
                  style={{ gridTemplateColumns: COLS }}
                >
                  <TypeIcon className={cn("h-3.5 w-3.5", TYPE_COLORS[tx.type])} strokeWidth={2.5} />
                  <span className="font-mono text-xs text-fg-secondary group-hover:text-brand-600 dark:group-hover:text-brand-500 transition-colors truncate">
                    {tx.id}
                  </span>
                  <span className="text-sm text-fg truncate">{customerName}</span>
                  <span className="text-sm text-fg-secondary truncate">{tx.counterpartyName ?? "—"}</span>
                  <span className="text-xs text-fg-muted uppercase font-medium">{tx.channel}</span>
                  <span className="text-sm text-fg font-medium tabular text-right">
                    {formatMoney(tx.amount, { compact: tx.amountUsd >= 100_000 })}
                  </span>
                  <RiskScoreBar score={tx.riskScore} />
                  <div className="flex items-center justify-end gap-2">
                    <TxStatusPill status={tx.status} />
                    <span className="text-xs text-fg-muted tabular w-12 text-right">
                      {formatRelativeTime(tx.occurredAt)}
                    </span>
                  </div>
                </Link>
              </motion.li>
            );
          })}
        </ol>
      )}

      {data && data.total > 0 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-border-subtle bg-subtle/40 text-xs text-fg-muted">
          <span>
            Showing <span className="text-fg">{items.length}</span> of{" "}
            <span className="text-fg tabular">{data.total.toLocaleString()}</span> transactions
          </span>
          <Pagination
            page={filters.page ?? 1}
            pageSize={filters.pageSize ?? 50}
            total={data.total}
            onPageChange={(p) => setFilter("page", p)}
          />
        </div>
      )}
    </div>
  );
}

function SortableTh({
  label,
  col,
  filters,
  onSort,
  align = "left",
}: {
  label: string;
  col: string;
  filters: { sortBy?: string; sortDir?: "asc" | "desc" };
  onSort: (col: string) => void;
  align?: "left" | "right";
}) {
  const active = filters.sortBy === col;
  return (
    <button
      onClick={() => onSort(col)}
      className={cn(
        "flex items-center gap-1 hover:text-fg transition-colors",
        align === "right" ? "justify-end" : "",
        active && "text-fg"
      )}
    >
      {label}
      <ArrowUpDown className={cn("h-3 w-3", active ? "opacity-100" : "opacity-40")} />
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
