"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, ScrollText, ChevronDown, Shield, FileSearch, X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { SkeletonRow } from "@/components/states/skeleton";
import { useAuditLog } from "../hooks/use-audit";
import { JsonDiff } from "./json-diff";
import { formatRelativeTime, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AuditEntry } from "@/types";
import type { AuditFilters } from "../types";

const ENTITY_TYPES: AuditEntry["entityType"][] = [
  "alert", "case", "customer", "transaction", "rule", "user",
];

const ACTION_GROUPS: Record<string, string[]> = {
  Mutations: ["alert.assign", "alert.resolve", "case.transition", "case.create", "case.sar_filed"],
  KYC: ["kyc.approve", "kyc.reject"],
  Security: ["user.login", "user.role_change", "rule.update"],
};

export function AuditLogTable() {
  const [filters, setFilters] = useState<AuditFilters>({ page: 1, pageSize: 50 });
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useAuditLog(filters);
  const items = data?.items ?? [];

  const setFilter = <K extends keyof AuditFilters>(k: K, v: AuditFilters[K]) =>
    setFilters((f) => ({ ...f, [k]: v, page: 1 }));

  const toggleEntityType = (t: AuditEntry["entityType"]) => {
    const cur = filters.entityType ?? [];
    setFilter(
      "entityType",
      cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]
    );
  };

  const hasFilters = !!(filters.search || filters.entityType?.length || filters.action?.length);

  if (isError) {
    return (
      <div className="rounded-xl border border-border-subtle bg-surface">
        <ErrorState onRetry={() => refetch()} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[260px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-fg-muted" />
          <Input
            value={filters.search ?? ""}
            onChange={(e) => setFilter("search", e.target.value)}
            placeholder="Search by action, actor, or entity ID…"
            className="pl-9 bg-surface border-border-subtle"
          />
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={() => setFilters({ page: 1, pageSize: 50 })}>
            <X className="h-3.5 w-3.5 mr-1" />
            Clear
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <span className="text-xs text-fg-muted mr-1">Entity</span>
        {ENTITY_TYPES.map((t) => {
          const active = filters.entityType?.includes(t);
          return (
            <button
              key={t}
              onClick={() => toggleEntityType(t)}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-md border transition-colors capitalize",
                active
                  ? "bg-brand-50 border-brand-500/40 text-brand-700 dark:text-brand-500"
                  : "bg-surface border-border-subtle text-fg-secondary hover:text-fg hover:border-border"
              )}
            >
              {t}
            </button>
          );
        })}
      </div>

      {/* Append-only banner */}
      <div className="rounded-md border border-border-subtle bg-subtle/40 p-2.5 flex items-center gap-2 text-xs text-fg-secondary">
        <Shield className="h-3.5 w-3.5 text-fg-muted shrink-0" />
        <span>
          This log is{" "}
          <span className="font-medium text-fg">append-only</span> and immutable.
          Entries are written by every state-changing action and retained per regulatory requirements.
        </span>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border-subtle bg-surface overflow-hidden">
        {isLoading ? (
          <div>{Array.from({ length: 12 }).map((_, i) => <SkeletonRow key={i} cols={5} />)}</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="No audit entries match"
            description="Try clearing filters above."
          />
        ) : (
          <ol className="divide-y divide-border-subtle">
            {items.map((entry) => (
              <AuditRow
                key={entry.id}
                entry={entry}
                expanded={expandedId === entry.id}
                onToggle={() => setExpandedId((prev) => (prev === entry.id ? null : entry.id))}
              />
            ))}
          </ol>
        )}

        {data && data.total > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border-subtle bg-subtle/40 text-xs text-fg-muted">
            <span>
              Showing <span className="text-fg">{items.length}</span> of{" "}
              <span className="text-fg tabular">{data.total.toLocaleString()}</span> entries
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setFilter("page", Math.max(1, (filters.page ?? 1) - 1))}
                disabled={(filters.page ?? 1) <= 1}
                className="px-2 py-1 rounded hover:bg-subtle disabled:opacity-30"
              >
                Previous
              </button>
              <span className="px-2 tabular">
                {filters.page} / {Math.max(1, Math.ceil(data.total / (filters.pageSize ?? 50)))}
              </span>
              <button
                onClick={() => setFilter("page", (filters.page ?? 1) + 1)}
                disabled={!data.hasMore}
                className="px-2 py-1 rounded hover:bg-subtle disabled:opacity-30"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AuditRow({
  entry, expanded, onToggle,
}: { entry: AuditEntry; expanded: boolean; onToggle: () => void }) {
  return (
    <li>
      <button
        onClick={onToggle}
        className="w-full grid grid-cols-[20px_140px_180px_1fr_140px_100px] gap-3 px-4 py-2.5 items-center hover:bg-subtle/60 transition-colors text-left"
      >
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-fg-muted transition-transform",
            expanded && "rotate-180"
          )}
        />
        <span className="font-mono text-xs text-fg-secondary truncate">
          {entry.id}
        </span>
        <span className="text-xs text-fg-muted truncate">
          {entry.actor.name}{" "}
          <span className="text-fg-muted/70">· {entry.actor.role}</span>
        </span>
        <div className="flex items-center gap-2 min-w-0">
          <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-subtle text-fg shrink-0">
            {entry.action}
          </code>
          <span className="text-xs text-fg-muted truncate">
            on{" "}
            <span className="capitalize">{entry.entityType}</span>{" "}
            <span className="font-mono text-fg-secondary">{entry.entityId}</span>
          </span>
        </div>
        <span className="text-xs text-fg-muted font-mono truncate">{entry.ip}</span>
        <span
          className="text-xs text-fg-muted tabular text-right"
          title={formatDate(entry.occurredAt, { withTime: true })}
        >
          {formatRelativeTime(entry.occurredAt)}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-12 pb-4 pt-2 space-y-3 bg-subtle/20">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <Field label="Action">
                  <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-overlay">
                    {entry.action}
                  </code>
                </Field>
                <Field label="Occurred">
                  <span className="text-fg">{formatDate(entry.occurredAt, { withTime: true })}</span>
                </Field>
                <Field label="Actor">
                  <span className="text-fg">
                    {entry.actor.name}{" "}
                    <span className="text-fg-muted">({entry.actor.role})</span>
                  </span>
                </Field>
                <Field label="Source IP">
                  <span className="font-mono text-xs">{entry.ip}</span>
                </Field>
              </div>

              {(entry.before || entry.after) && (
                <div>
                  <p className="text-xs font-medium text-fg mb-1.5 flex items-center gap-1.5">
                    <FileSearch className="h-3 w-3 text-fg-muted" />
                    State diff
                  </p>
                  <JsonDiff before={entry.before} after={entry.after} />
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-fg-muted uppercase tracking-wide text-[10px] font-medium mb-0.5">{label}</p>
      <div>{children}</div>
    </div>
  );
}
