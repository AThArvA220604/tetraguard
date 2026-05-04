"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useAlertsWorkbench } from "../store/alerts-workbench.store";
import type { AlertStatus, Severity } from "@/types";

const STATUSES: { value: AlertStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "investigating", label: "Investigating" },
  { value: "escalated", label: "Escalated" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
];

const SEVERITIES: { value: Severity; label: string }[] = [
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

export function AlertFilters() {
  const filters = useAlertsWorkbench((s) => s.filters);
  const setFilter = useAlertsWorkbench((s) => s.setFilter);
  const resetFilters = useAlertsWorkbench((s) => s.resetFilters);

  const hasFilters =
    Boolean(filters.search) ||
    Boolean(filters.status?.length) ||
    Boolean(filters.severity?.length) ||
    Boolean(filters.assignedToMe);

  const toggleStatus = (s: AlertStatus) => {
    const current = filters.status ?? [];
    setFilter("status", current.includes(s) ? current.filter((x) => x !== s) : [...current, s]);
  };
  const toggleSeverity = (s: Severity) => {
    const current = filters.severity ?? [];
    setFilter("severity", current.includes(s) ? current.filter((x) => x !== s) : [...current, s]);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[260px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-fg-muted" />
          <Input
            value={filters.search ?? ""}
            onChange={(e) => setFilter("search", e.target.value)}
            placeholder="Search by customer, rule, or alert ID…"
            className="pl-9 bg-surface border-border-subtle"
          />
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border-subtle bg-surface">
            <Switch
              id="assigned-to-me"
              checked={Boolean(filters.assignedToMe)}
              onCheckedChange={(v) => setFilter("assignedToMe", v)}
            />
            <Label htmlFor="assigned-to-me" className="text-sm cursor-pointer">
              Assigned to me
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
        {STATUSES.map((s) => {
          const active = filters.status?.includes(s.value);
          return (
            <button
              key={s.value}
              onClick={() => toggleStatus(s.value)}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-md border transition-colors",
                active
                  ? "bg-brand-50 border-brand-500/40 text-brand-700 dark:text-brand-500"
                  : "bg-surface border-border-subtle text-fg-secondary hover:text-fg hover:border-border"
              )}
            >
              {s.label}
            </button>
          );
        })}

        <span className="text-xs text-fg-muted mx-2">·</span>
        <span className="text-xs text-fg-muted mr-1">Severity</span>
        {SEVERITIES.map((s) => {
          const active = filters.severity?.includes(s.value);
          return (
            <button
              key={s.value}
              onClick={() => toggleSeverity(s.value)}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-md border transition-colors",
                active
                  ? "bg-brand-50 border-brand-500/40 text-brand-700 dark:text-brand-500"
                  : "bg-surface border-border-subtle text-fg-secondary hover:text-fg hover:border-border"
              )}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
