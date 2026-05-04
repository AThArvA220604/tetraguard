"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useTransactionsWorkbench } from "../store/transactions-workbench.store";
import type { TxStatus, TxChannel } from "@/types";

const STATUSES: { value: TxStatus; label: string }[] = [
  { value: "cleared", label: "Cleared" },
  { value: "reviewing", label: "Reviewing" },
  { value: "flagged", label: "Flagged" },
  { value: "blocked", label: "Blocked" },
];

const CHANNELS: { value: TxChannel; label: string }[] = [
  { value: "wire", label: "Wire" },
  { value: "ach", label: "ACH" },
  { value: "card", label: "Card" },
  { value: "crypto", label: "Crypto" },
  { value: "cash", label: "Cash" },
  { value: "internal", label: "Internal" },
];

export function TransactionFilters() {
  const filters = useTransactionsWorkbench((s) => s.filters);
  const setFilter = useTransactionsWorkbench((s) => s.setFilter);
  const resetFilters = useTransactionsWorkbench((s) => s.resetFilters);

  const hasFilters =
    Boolean(filters.search) ||
    Boolean(filters.status?.length) ||
    Boolean(filters.channel?.length) ||
    Boolean(filters.flaggedOnly);

  const toggle = <K extends "status" | "channel">(key: K, value: NonNullable<TxStatus | TxChannel>) => {
    const cur = (filters[key] as Array<typeof value> | undefined) ?? [];
    setFilter(key, cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value]);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[280px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-fg-muted" />
          <Input
            value={filters.search ?? ""}
            onChange={(e) => setFilter("search", e.target.value)}
            placeholder="Search by transaction ID, customer, or counterparty…"
            className="pl-9 bg-surface border-border-subtle"
          />
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border-subtle bg-surface">
            <Switch
              id="flagged-only"
              checked={Boolean(filters.flaggedOnly)}
              onCheckedChange={(v) => setFilter("flaggedOnly", v)}
            />
            <Label htmlFor="flagged-only" className="text-sm cursor-pointer">
              Flagged only
            </Label>
          </div>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <X className="h-3.5 w-3.5 mr-1" />
              Clear
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <span className="text-xs text-fg-muted mr-1">Status</span>
        {STATUSES.map((s) => (
          <Chip
            key={s.value}
            label={s.label}
            active={filters.status?.includes(s.value) ?? false}
            onClick={() => toggle("status", s.value)}
          />
        ))}
        <span className="text-xs text-fg-muted mx-2">·</span>
        <span className="text-xs text-fg-muted mr-1">Channel</span>
        {CHANNELS.map((c) => (
          <Chip
            key={c.value}
            label={c.label}
            active={filters.channel?.includes(c.value) ?? false}
            onClick={() => toggle("channel", c.value)}
          />
        ))}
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
