import { StatusBadge } from "@/components/ui/status-badge";
import type { CaseState } from "@/types";
import { CASE_STATE_LABELS } from "../lib/state-machine";

const STATE_TONE: Record<CaseState, { tone: string; dot: string }> = {
  new:            { tone: "bg-status-info/10 text-status-info border-status-info/20",            dot: "bg-status-info" },
  investigating:  { tone: "bg-brand-50 text-brand-700 dark:text-brand-500 border-brand-500/20",  dot: "bg-brand-500" },
  escalated:      { tone: "bg-risk-high-bg text-risk-high border-risk-high/20",                  dot: "bg-risk-high" },
  pending_review: { tone: "bg-risk-medium-bg text-risk-medium border-risk-medium/20",            dot: "bg-risk-medium" },
  resolved:       { tone: "bg-risk-low-bg text-risk-low border-risk-low/20",                     dot: "bg-risk-low" },
  closed:         { tone: "bg-subtle text-fg-muted border-border-subtle",                        dot: "bg-fg-muted" },
};

export function CaseStatePill({ state, className }: { state: CaseState; className?: string }) {
  const t = STATE_TONE[state];
  return (
    <StatusBadge
      label={CASE_STATE_LABELS[state]}
      toneClass={t.tone}
      dotClass={t.dot}
      className={className}
    />
  );
}
