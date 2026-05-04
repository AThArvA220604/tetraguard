"use client";

import { motion } from "framer-motion";
import {
  CheckCircle2,
  AlertOctagon,
  Ban,
  Sparkles,
  FileSearch,
  Bell,
  CircleDot,
} from "lucide-react";
import { Skeleton } from "@/components/states/skeleton";
import { useTransactionTimeline } from "../hooks/use-transactions";
import { formatRelativeTime, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TransactionTimelineEvent } from "../types";

const KIND_CONFIG: Record<TransactionTimelineEvent["kind"], { icon: typeof CircleDot; tone: string }> = {
  created: { icon: CircleDot, tone: "text-fg-muted bg-subtle" },
  scored: { icon: Sparkles, tone: "text-brand-600 dark:text-brand-500 bg-brand-50" },
  flagged: { icon: AlertOctagon, tone: "text-risk-medium bg-risk-medium-bg" },
  alert_generated: { icon: Bell, tone: "text-risk-high bg-risk-high-bg" },
  reviewed: { icon: FileSearch, tone: "text-status-info bg-status-info/10" },
  blocked: { icon: Ban, tone: "text-risk-critical bg-risk-critical-bg" },
  cleared: { icon: CheckCircle2, tone: "text-risk-low bg-risk-low-bg" },
};

export function TransactionTimeline({ txId }: { txId: string }) {
  const { data, isLoading } = useTransactionTimeline(txId);

  if (isLoading || !data) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <ol className="relative space-y-4">
      {data.map((event, idx) => {
        const config = KIND_CONFIG[event.kind];
        const Icon = config.icon;
        const isLast = idx === data.length - 1;

        return (
          <motion.li
            key={event.id}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22, delay: idx * 0.05 }}
            className="relative pl-9"
          >
            {!isLast && (
              <span
                aria-hidden
                className="absolute left-3 top-7 bottom-[-1rem] w-px bg-border-subtle"
              />
            )}
            <span
              className={cn(
                "absolute left-0 top-0.5 h-6 w-6 rounded-full flex items-center justify-center",
                config.tone
              )}
            >
              <Icon className="h-3 w-3" strokeWidth={2.25} />
            </span>
            <div className="space-y-0.5">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm text-fg leading-snug">{event.detail}</p>
                <time
                  className="text-xs text-fg-muted tabular shrink-0"
                  title={formatDate(event.ts, { withTime: true })}
                >
                  {formatRelativeTime(event.ts)}
                </time>
              </div>
              {event.actor && (
                <p className="text-xs text-fg-muted">
                  {event.actor.type === "system" ? "🤖" : "👤"} {event.actor.name}
                </p>
              )}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
