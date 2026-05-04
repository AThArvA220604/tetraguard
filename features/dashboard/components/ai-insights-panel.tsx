"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Sparkles, ChevronDown, ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/states/skeleton";
import { useDashboardInsights } from "../hooks/use-dashboard";
import { SeverityBadge } from "@/features/alerts";
import { formatRelativeTime } from "@/lib/format";
import { RISK_TOKENS } from "@/lib/risk";
import { cn } from "@/lib/utils";
import type { AiInsightSummary } from "../types";

export function AiInsightsPanel() {
  const { data, isLoading } = useDashboardInsights();

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center h-5 w-5 rounded bg-brand-50 dark:bg-brand-50/40">
              <Sparkles className="h-3 w-3 text-brand-600 dark:text-brand-500" />
            </span>
            <CardTitle className="text-h3">SentinelX insights</CardTitle>
          </div>
          <CardDescription>Patterns the AI surfaced in the last hour</CardDescription>
        </div>
        <Link
          href="/sentinel"
          className="text-xs font-medium text-brand-600 dark:text-brand-500 hover:underline shrink-0"
        >
          View all
        </Link>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading || !data ? (
          <>
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </>
        ) : (
          data.map((insight, i) => <InsightCard key={insight.id} insight={insight} index={i} />)
        )}
      </CardContent>
    </Card>
  );
}

function InsightCard({ insight, index }: { insight: AiInsightSummary; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const accent = RISK_TOKENS[insight.severity];

  return (
    <motion.article
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.05 }}
      className={cn(
        "group rounded-lg border bg-surface p-3.5 transition-colors hover:border-border",
        accent.border
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "mt-1.5 h-1.5 w-1.5 rounded-full shrink-0",
            accent.dot,
            insight.severity === "critical" && "animate-pulse-ring"
          )}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1 text-xs text-fg-muted">
            <SeverityBadge severity={insight.severity} variant="dot" />
            <span>·</span>
            <span className="tabular">{insight.confidence}% confidence</span>
            <span>·</span>
            <time className="tabular">{formatRelativeTime(insight.createdAt)}</time>
          </div>
          <h4 className="text-sm font-medium text-fg leading-snug">{insight.headline}</h4>

          <button
            onClick={() => setExpanded((v) => !v)}
            className="mt-2 inline-flex items-center gap-1 text-xs text-fg-secondary hover:text-fg transition-colors"
          >
            <ChevronDown
              size={12}
              className={cn("transition-transform", expanded && "rotate-180")}
            />
            Why this was flagged
          </button>

          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-2.5 pl-3 border-l border-border-subtle space-y-1.5">
                  {insight.reasons.map((r, idx) => (
                    <div key={idx} className="text-xs flex items-baseline gap-2">
                      <span className="text-fg-muted shrink-0 tabular">
                        {r.weight > 0 ? "+" : ""}
                        {r.weight.toFixed(2)}
                      </span>
                      <p className="text-fg-secondary leading-snug">
                        <span className="font-medium text-fg">{r.feature}:</span> {r.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-border-subtle flex items-center justify-between">
        <span className="text-xs text-fg-muted">
          {insight.evidenceCount} evidence items
        </span>
        <Link
          href="/sentinel"
          className="inline-flex items-center gap-0.5 text-xs font-medium text-brand-600 dark:text-brand-500 hover:gap-1 transition-all"
        >
          Investigate
          <ArrowUpRight size={12} />
        </Link>
      </div>
    </motion.article>
  );
}
