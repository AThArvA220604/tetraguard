"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { UserCheck, Search, ArrowUpDown, AlertTriangle, Building2, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { SkeletonRow } from "@/components/states/skeleton";
import { useKycCustomers } from "../hooks/use-kyc";
import { KycStatusPill } from "./kyc-status-pill";
import { RiskBandBadge } from "./risk-band-badge";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { KycFilters, KycStatus } from "../types";
import type { CustomerType, RiskBand } from "@/types";

const COLS = "1fr 90px 110px 100px 110px 100px 100px";

const STATUSES: { value: KycStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "in_review", label: "In review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "expired", label: "Expired" },
];

const BANDS: RiskBand[] = ["critical", "high", "medium", "low"];
const TYPES: { value: CustomerType; label: string; icon: typeof User }[] = [
  { value: "individual", label: "Individual", icon: User },
  { value: "business", label: "Business", icon: Building2 },
];

export function KycQueueTable() {
  const [filters, setFilters] = useState<KycFilters>({
    page: 1,
    pageSize: 25,
    sortBy: "daysInQueue",
    sortDir: "desc",
  });

  const { data, isLoading, isError, refetch, isFetching } = useKycCustomers(filters);
  const setFilter = <K extends keyof KycFilters>(k: K, v: KycFilters[K]) =>
    setFilters((f) => ({ ...f, [k]: v, page: 1 }));

  // toggle accepts a key whose value type is an array (e.g. KycStatus[], RiskBand[]) and toggles
  // a value into/out of that array, while keeping all the surrounding KycFilters types intact.
  const toggle = <K extends "kycStatus" | "riskBand" | "type">(
    key: K,
    value: NonNullable<KycFilters[K]>[number]
  ) => {
    const cur = (filters[key] ?? []) as Array<NonNullable<KycFilters[K]>[number]>;
    const next = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value];
    setFilter(key, next as KycFilters[K]);
  };

  const sort = (col: string) => {
    if (filters.sortBy === col) setFilter("sortDir", filters.sortDir === "asc" ? "desc" : "asc");
    else {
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

  const items = data?.items ?? [];

  return (
    <div className="space-y-3">
      {/* Search + toggles */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[280px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-fg-muted" />
          <Input
            value={filters.search ?? ""}
            onChange={(e) => setFilter("search", e.target.value)}
            placeholder="Search by legal name, customer ID, or external ID…"
            className="pl-9 bg-surface border-border-subtle"
          />
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <ToggleSwitch
            id="kyc-pep"
            label="PEP"
            checked={Boolean(filters.pepOnly)}
            onChange={(v) => setFilter("pepOnly", v)}
          />
          <ToggleSwitch
            id="kyc-sanc"
            label="Sanctions"
            checked={Boolean(filters.sanctionedOnly)}
            onChange={(v) => setFilter("sanctionedOnly", v)}
          />
        </div>
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-xs text-fg-muted mr-1">Status</span>
        {STATUSES.map((s) => (
          <Chip
            key={s.value}
            label={s.label}
            active={filters.kycStatus?.includes(s.value) ?? false}
            onClick={() => toggle("kycStatus", s.value)}
          />
        ))}
        <span className="text-xs text-fg-muted mx-2">·</span>
        <span className="text-xs text-fg-muted mr-1">Risk</span>
        {BANDS.map((b) => (
          <Chip
            key={b}
            label={b[0].toUpperCase() + b.slice(1)}
            active={filters.riskBand?.includes(b) ?? false}
            onClick={() => toggle("riskBand", b)}
          />
        ))}
        <span className="text-xs text-fg-muted mx-2">·</span>
        <span className="text-xs text-fg-muted mr-1">Type</span>
        {TYPES.map((t) => (
          <Chip
            key={t.value}
            label={t.label}
            active={filters.type?.includes(t.value) ?? false}
            onClick={() => toggle("type", t.value)}
          />
        ))}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border-subtle bg-surface overflow-hidden">
        <div
          className="grid gap-3 px-4 py-2.5 border-b border-border-subtle bg-subtle/40 text-xs font-medium text-fg-muted uppercase tracking-wide"
          style={{ gridTemplateColumns: COLS }}
        >
          <SortableTh label="Customer" col="legalName" filters={filters} onSort={sort} />
          <div>Type</div>
          <SortableTh label="Risk" col="currentRiskScore" filters={filters} onSort={sort} />
          <div>Status</div>
          <div>Flags</div>
          <SortableTh label="In queue" col="daysInQueue" filters={filters} onSort={sort} align="right" />
          <div className="text-right">Docs</div>
        </div>

        {isLoading ? (
          <div>{Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={6} />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={UserCheck} title="No customers match" description="Try adjusting filters above." />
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
                  href={`/kyc/${c.id}`}
                  className="grid gap-3 px-4 py-3 items-center hover:bg-subtle/60 transition-colors group"
                  style={{ gridTemplateColumns: COLS }}
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <span
                      className={cn(
                        "h-7 w-7 rounded-md flex items-center justify-center shrink-0 text-xs font-semibold",
                        c.type === "business"
                          ? "bg-brand-50 text-brand-700 dark:text-brand-500"
                          : "bg-subtle text-fg-secondary"
                      )}
                    >
                      {c.legalName
                        .split(" ")
                        .map((p) => p[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-fg truncate group-hover:text-brand-600 dark:group-hover:text-brand-500 transition-colors">
                        {c.legalName}
                      </p>
                      <p className="text-xs text-fg-muted truncate font-mono">{c.id}</p>
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-fg-secondary capitalize">{c.type}</span>
                  </div>
                  <RiskBandBadge band={c.currentRiskBand} score={c.currentRiskScore} />
                  <KycStatusPill status={c.kycStatus} />
                  <div className="flex items-center gap-1 flex-wrap">
                    {c.pepStatus && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-risk-medium-bg text-risk-medium">
                        PEP
                      </span>
                    )}
                    {c.sanctionsHit && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-risk-critical-bg text-risk-critical">
                        <AlertTriangle className="h-2.5 w-2.5" />
                        SANC
                      </span>
                    )}
                    {!c.pepStatus && !c.sanctionsHit && <span className="text-fg-muted text-xs">—</span>}
                  </div>
                  <span className="text-xs text-fg-secondary tabular text-right">
                    {c.daysInQueue}d
                  </span>
                  <span className="text-xs text-fg-secondary tabular text-right">
                    {c.documents.filter((d) => d.status === "verified").length}/{c.documents.length}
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
              <span className="text-fg tabular">{data.total}</span> customers
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setFilter("page", Math.max(1, (filters.page ?? 1) - 1))}
                disabled={(filters.page ?? 1) <= 1}
                className="px-2 py-1 rounded hover:bg-subtle disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="px-2 tabular">
                {filters.page} / {Math.max(1, Math.ceil(data.total / (filters.pageSize ?? 25)))}
              </span>
              <button
                onClick={() => setFilter("page", (filters.page ?? 1) + 1)}
                disabled={!data.hasMore}
                className="px-2 py-1 rounded hover:bg-subtle disabled:opacity-30 disabled:cursor-not-allowed"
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

function ToggleSwitch({
  id, label, checked, onChange,
}: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border-subtle bg-surface">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="text-sm cursor-pointer">{label}</Label>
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

function SortableTh({
  label, col, filters, onSort, align = "left",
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
