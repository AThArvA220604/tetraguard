"use client";

import { motion } from "framer-motion";
import { ShieldAlert, ShieldCheck, History } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/states/skeleton";
import { EmptyState } from "@/components/states/empty-state";
import { useScreeningHistory } from "../hooks/use-sanctions";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ScreeningResult } from "../types";

interface ScreeningHistoryProps {
  onSelect: (result: ScreeningResult) => void;
  selectedId?: string;
}

export function ScreeningHistory({ onSelect, selectedId }: ScreeningHistoryProps) {
  const { data, isLoading } = useScreeningHistory();

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader>
        <CardTitle className="text-h3 flex items-center gap-2">
          <History className="h-4 w-4 text-fg-muted" />
          Recent screenings
        </CardTitle>
        <CardDescription>Click any entry to review matches</CardDescription>
      </CardHeader>
      <CardContent className="space-y-1">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))
        ) : !data || data.length === 0 ? (
          <EmptyState
            icon={History}
            title="No screenings yet"
            description="Run a screening above to see history."
            size="sm"
          />
        ) : (
          data.map((result, i) => {
            const matchCount = result.matches.length;
            const hasCritical = result.matches.some(
              (m) => m.matchScore >= 85 && m.outcome !== "false_match"
            );
            const isSelected = result.id === selectedId;

            return (
              <motion.button
                key={result.id}
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.18, delay: Math.min(i * 0.03, 0.2) }}
                onClick={() => onSelect(result)}
                className={cn(
                  "w-full flex items-center gap-3 p-2.5 rounded-md text-left transition-colors",
                  isSelected
                    ? "bg-brand-50 dark:bg-brand-50/30"
                    : "hover:bg-subtle"
                )}
              >
                <span
                  className={cn(
                    "h-8 w-8 rounded-md flex items-center justify-center shrink-0",
                    matchCount === 0
                      ? "bg-risk-low-bg text-risk-low"
                      : hasCritical
                      ? "bg-risk-critical-bg text-risk-critical"
                      : "bg-risk-medium-bg text-risk-medium"
                  )}
                >
                  {matchCount === 0 ? (
                    <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <ShieldAlert className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-fg truncate">{result.input.fullName}</p>
                  <p className="text-xs text-fg-muted truncate">
                    {matchCount === 0
                      ? "No matches"
                      : `${matchCount} ${matchCount === 1 ? "match" : "matches"}`}
                    {" · "}
                    {formatRelativeTime(result.screenedAt)}
                  </p>
                </div>
              </motion.button>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
