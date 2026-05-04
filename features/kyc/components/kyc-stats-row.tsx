"use client";

import { Clock, FileSearch, CheckCircle2, XCircle } from "lucide-react";
import { useKycStats } from "../hooks/use-kyc";
import { SkeletonCard } from "@/components/states/skeleton";
import { cn } from "@/lib/utils";

export function KycStatsRow() {
  const { data, isLoading } = useKycStats();

  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  const stats = [
    { label: "Pending", value: data.pending, icon: Clock, tone: "text-status-info" },
    { label: "In review", value: data.inReview, icon: FileSearch, tone: "text-brand-600 dark:text-brand-500" },
    { label: "Approved today", value: data.approvedToday, icon: CheckCircle2, tone: "text-risk-low" },
    { label: "Rejected today", value: data.rejectedToday, icon: XCircle, tone: "text-risk-critical" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((s) => {
        const Icon = s.icon;
        return (
          <div
            key={s.label}
            className="rounded-xl border border-border-subtle bg-surface p-4 flex items-center gap-3"
          >
            <div className={cn("h-9 w-9 rounded-md bg-subtle flex items-center justify-center", s.tone)}>
              <Icon className="h-4 w-4" strokeWidth={2} />
            </div>
            <div>
              <p className="text-xs text-fg-muted uppercase tracking-wide font-medium">{s.label}</p>
              <p className="text-h2 tabular text-fg leading-none mt-0.5">{s.value}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
