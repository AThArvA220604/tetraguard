"use client";

import { useState, useMemo } from "react";
import { Sparkles } from "lucide-react";
import { useSentinelInsights } from "../hooks/use-sentinel";
import { InsightCard } from "./insight-card";
import { EmptyState } from "@/components/states/empty-state";
import { Skeleton } from "@/components/states/skeleton";
import { cn } from "@/lib/utils";
import type { Severity } from "@/types";

const FILTERS: Array<{ value: "all" | Severity; label: string }> = [
  { value: "all", label: "All" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

export function InsightsFeed() {
  const { data, isLoading } = useSentinelInsights();
  const [filter, setFilter] = useState<"all" | Severity>("all");

  const filtered = useMemo(() => {
    if (!data) return [];
    if (filter === "all") return data;
    return data.filter((i) => i.severity === filter);
  }, [data, filter]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="text-sm text-fg-muted">
          {isLoading
            ? "Loading insights…"
            : `${filtered.length} insight${filtered.length === 1 ? "" : "s"} surfaced in the last hour`}
        </div>

        <div className="inline-flex items-center rounded-md border border-border-subtle bg-subtle p-0.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "px-2.5 h-7 text-xs font-medium rounded-[5px] transition-colors",
                filter === f.value
                  ? "bg-surface text-fg shadow-xs"
                  : "text-fg-muted hover:text-fg"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-surface">
          <EmptyState
            icon={Sparkles}
            title="No matching insights"
            description="Try a different severity filter, or check back as SentinelX continues to surface patterns."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((insight, i) => (
            <InsightCard key={insight.id} insight={insight} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
