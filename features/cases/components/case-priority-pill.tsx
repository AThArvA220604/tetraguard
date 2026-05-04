import { StatusBadge } from "@/components/ui/status-badge";
import type { CasePriority } from "@/types";

const PRIORITY_TONE: Record<CasePriority, { tone: string; dot: string; label: string }> = {
  urgent: { tone: "bg-risk-critical-bg text-risk-critical border-risk-critical/30",  dot: "bg-risk-critical", label: "Urgent" },
  high:   { tone: "bg-risk-high-bg text-risk-high border-risk-high/20",              dot: "bg-risk-high",     label: "High" },
  medium: { tone: "bg-risk-medium-bg text-risk-medium border-risk-medium/20",        dot: "bg-risk-medium",   label: "Medium" },
  low:    { tone: "bg-subtle text-fg-muted border-border-subtle",                    dot: "bg-fg-muted",      label: "Low" },
};

export function CasePriorityPill({ priority, className }: { priority: CasePriority; className?: string }) {
  const s = PRIORITY_TONE[priority];
  return <StatusBadge label={s.label} toneClass={s.tone} dotClass={s.dot} className={className} />;
}
