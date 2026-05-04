"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Briefcase, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { SkeletonRow } from "@/components/states/skeleton";
import { useCases } from "../hooks/use-cases";
import { CasePriorityPill } from "./case-priority-pill";
import { CaseStatePill } from "./case-state-pill";
import { CASE_STATE_LABELS } from "../lib/state-machine";
import { formatRelativeTime } from "@/lib/format";
import type { CaseFilters, CaseState, CasePriority } from "../types";

const COLS = "140px 100px 1fr 110px 130px 100px 100px";

const STATES: CaseState[] = ["new", "investigating", "escalated", "pending_review", "resolved", "closed"];
const PRIORITIES: CasePriority[] = ["urgent", "high", "medium", "low"];

export function CasesTable() {
  const [filters, setFilters] = useState<CaseFilters>({
    page: 1,
    pageSize: 25,
    sortBy: "openedAt",
    sortDir: "desc",
  });

  const { data, isLoading, isError, refetch, isFetching } = useCases(filters);

  const setFilter = <K extends keyof CaseFilters>(k: K, v: CaseFilters[K]) =>
    setFilters((f) => ({ ...f, [k]: v, page: 1 }));

  const toggleState = (s: CaseState) => {
    const cur = filters.state ?? [];
    setFilter("state", cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]);
  };
  const togglePriority = (p: CasePriority) => {
    const cur = filters.priority ?? [];
    setFilter("priority", cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]);
  };

  if (isError) {
    return (
      <div className="rounded-xl border border-border-subtle bg-surface">
        <ErrorState onRetry={() => refetch()} />
      </div>
    );
  }

  const items = data?.items ?? [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[260px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-fg-muted" />
          <Input
            value={filters.search ?? ""}
            onChange={(e) => setFilter("search", e.target.value)}
            placeholder="Search by case number, customer, or ID…"
            className="pl-9 bg-surface border-border-subtle"
          />
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border-subtle bg-surface">
            <Switch
              id="case-mine"
              checked={Boolean(filters.assignedToMe)}
              onCheckedChange={(v) => setFilter("assignedToMe", v)}
            />
            <Label htmlFor="case-mine" className="text-sm cursor-pointer">My cases</Label>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <span className="text-xs text-fg-muted mr-1">State</span>
        {STATES.map((s) => (
          <Chip
            key={s}
            label={CASE_STATE_LABELS[s]}
            active={filters.state?.includes(s) ?? false}
            onClick={() => toggleState(s)}
          />
        ))}
        <span className="text-xs text-fg-muted mx-2">·</span>
        <span className="text-xs text-fg-muted mr-1">Priority</span>
        {PRIORITIES.map((p) => (
          <Chip
            key={p}
            label={p[0].toUpperCase() + p.slice(1)}
            active={filters.priority?.includes(p) ?? false}
            onClick={() => togglePriority(p)}
          />
        ))}
      </div>

      <div className="rounded-xl border border-border-subtle bg-surface overflow-hidden">
        <div
          className="grid gap-3 px-4 py-2.5 border-b border-border-subtle bg-subtle/40 text-xs font-medium text-fg-muted uppercase tracking-wide"
          style={{ gridTemplateColumns: COLS }}
        >
          <div>Case</div>
          <div>Priority</div>
          <div>Customer</div>
          <div>State</div>
          <div>Assignee</div>
          <div className="text-right">Alerts</div>
          <div className="text-right">Opened</div>
        </div>

        {isLoading ? (
          <div>
            {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={6} />)}
          </div>
        ) : items.length === 0 ? (
          <EmptyState icon={Briefcase} title="No cases found" description="Try adjusting filters above." />
        ) : (
          <ol className={cn("divide-y divide-border-subtle", isFetching && "opacity-70")}>
            {items.map((c, idx) => (
              <motion.li
                key={c.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.15, delay: Math.min(idx * 0.012, 0.15) }}
              >
                <Link
                  href={`/cases/${c.id}`}
                  className="grid gap-3 px-4 py-3 items-center hover:bg-subtle/60 transition-colors group"
                  style={{ gridTemplateColumns: COLS }}
                >
                  <span className="font-mono text-xs text-fg group-hover:text-brand-600 dark:group-hover:text-brand-500 truncate">
                    {c.caseNumber}
                  </span>
                  <div><CasePriorityPill priority={c.priority} /></div>
                  <span className="text-sm text-fg truncate">{c.customerName}</span>
                  <div><CaseStatePill state={c.state} /></div>
                  <span className="text-sm text-fg-secondary truncate">
                    {c.assignedTo?.name ?? <span className="text-fg-muted">Unassigned</span>}
                  </span>
                  <span className="text-sm text-fg-secondary tabular text-right">{c.alertIds.length}</span>
                  <span className="text-xs text-fg-muted tabular text-right">
                    {formatRelativeTime(c.openedAt)}
                  </span>
                </Link>
              </motion.li>
            ))}
          </ol>
        )}

        {data && data.total > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border-subtle bg-subtle/40 text-xs text-fg-muted">
            <span>
              Showing <span className="text-fg">{items.length}</span> of{" "}
              <span className="text-fg tabular">{data.total}</span> cases
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-2.5 py-1 text-xs font-medium rounded-md border transition-colors",
        active
          ? "bg-brand-50 border-brand-500/40 text-brand-700 dark:text-brand-500"
          : "bg-surface border-border-subtle text-fg-secondary hover:text-fg hover:border-border"
      )}
    >
      {label}
    </button>
  );
}
