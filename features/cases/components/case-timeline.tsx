"use client";

import { motion } from "framer-motion";
import {
  CircleDot,
  ArrowRight,
  MessageSquare,
  Link2,
  Paperclip,
  FileCheck2,
} from "lucide-react";
import { Skeleton } from "@/components/states/skeleton";
import { useCaseTimeline } from "../hooks/use-cases";
import { formatRelativeTime, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CaseTimelineEntry } from "../types";

const KIND_CONFIG: Record<CaseTimelineEntry["kind"], { icon: typeof CircleDot; tone: string }> = {
  created: { icon: CircleDot, tone: "text-fg-muted bg-subtle" },
  transition: { icon: ArrowRight, tone: "text-brand-600 dark:text-brand-500 bg-brand-50" },
  comment: { icon: MessageSquare, tone: "text-status-info bg-status-info/10" },
  alert_linked: { icon: Link2, tone: "text-fg-secondary bg-subtle" },
  evidence_added: { icon: Paperclip, tone: "text-fg-secondary bg-subtle" },
  sar_filed: { icon: FileCheck2, tone: "text-risk-critical bg-risk-critical-bg" },
};

export function CaseTimeline({ caseId }: { caseId: string }) {
  const { data, isLoading } = useCaseTimeline(caseId);

  if (isLoading || !data) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <ol className="relative space-y-5">
      {data.map((event, idx) => {
        const config = KIND_CONFIG[event.kind];
        const Icon = config.icon;
        const isLast = idx === data.length - 1;

        return (
          <motion.li
            key={event.id}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22, delay: idx * 0.04 }}
            className="relative pl-9"
          >
            {!isLast && (
              <span
                aria-hidden
                className="absolute left-3 top-7 bottom-[-1.25rem] w-px bg-border-subtle"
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
            <div className="space-y-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm text-fg leading-snug">{event.detail}</p>
                <time
                  className="text-xs text-fg-muted tabular shrink-0"
                  title={formatDate(event.ts, { withTime: true })}
                >
                  {formatRelativeTime(event.ts)}
                </time>
              </div>
              <p className="text-xs text-fg-muted">
                {event.actor.name}{" "}
                <span className="text-fg-muted/70">· {event.actor.role.replace("_", " ")}</span>
              </p>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
