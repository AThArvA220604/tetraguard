import { StatusBadge } from "@/components/ui/status-badge";
import type { AlertStatus } from "@/types";

const ALERT_TONE: Record<AlertStatus, { tone: string; dot: string; label: string }> = {
  open:          { tone: "bg-status-info/10 text-status-info border-status-info/20",                                 dot: "bg-status-info",   label: "Open" },
  investigating: { tone: "bg-brand-50 text-brand-600 dark:text-brand-500 border-brand-500/20",                       dot: "bg-brand-500",     label: "Investigating" },
  escalated:     { tone: "bg-risk-high-bg text-risk-high border-risk-high/20",                                       dot: "bg-risk-high",     label: "Escalated" },
  resolved:      { tone: "bg-risk-low-bg text-risk-low border-risk-low/20",                                          dot: "bg-risk-low",      label: "Resolved" },
  dismissed:     { tone: "bg-subtle text-fg-muted border-border-subtle",                                             dot: "bg-fg-muted",      label: "Dismissed" },
};

export function AlertStatusPill({ status, className }: { status: AlertStatus; className?: string }) {
  const s = ALERT_TONE[status];
  return <StatusBadge label={s.label} toneClass={s.tone} dotClass={s.dot} className={className} />;
}
