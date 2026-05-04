"use client";

import { Check } from "lucide-react";
import { CASE_STATES, CASE_STATE_LABELS, stateProgressIndex } from "../lib/state-machine";
import { cn } from "@/lib/utils";
import type { CaseState } from "@/types";

const VISIBLE: CaseState[] = ["new", "investigating", "escalated", "pending_review", "closed"];

interface CaseStateStripProps {
  state: CaseState;
  className?: string;
}

export function CaseStateStrip({ state, className }: CaseStateStripProps) {
  const currentIdx = stateProgressIndex(state);
  const isResolved = state === "resolved";

  return (
    <div className={cn("flex items-center w-full", className)}>
      {VISIBLE.map((s, idx) => {
        const sIdx = stateProgressIndex(s);
        const isCurrent = state === s || (isResolved && s === "closed");
        const isPast = sIdx < currentIdx && !isResolved;
        const isPassed = isPast || (isResolved && s !== "closed");
        const isLast = idx === VISIBLE.length - 1;

        return (
          <div key={s} className={cn("flex items-center", !isLast && "flex-1")}>
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div
                className={cn(
                  "h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-medium tabular border-2 transition-all",
                  isCurrent && "bg-brand-500 text-white border-brand-500 shadow-ring-brand",
                  isPassed && !isCurrent && "bg-risk-low text-fg-on-risk border-risk-low",
                  !isCurrent && !isPassed && "bg-surface text-fg-muted border-border"
                )}
              >
                {isPassed && !isCurrent ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </div>
              <span
                className={cn(
                  "text-[11px] font-medium whitespace-nowrap",
                  isCurrent ? "text-fg" : isPassed ? "text-fg-secondary" : "text-fg-muted"
                )}
              >
                {CASE_STATE_LABELS[s]}
              </span>
            </div>
            {!isLast && (
              <div
                className={cn(
                  "h-0.5 flex-1 mx-2 mb-5 rounded-full transition-colors",
                  isPassed ? "bg-risk-low" : "bg-border-subtle"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
