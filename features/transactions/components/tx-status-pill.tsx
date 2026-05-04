import { StatusBadge } from "@/components/ui/status-badge";
import type { TxStatus } from "@/types";

const TX_TONE: Record<TxStatus, { tone: string; dot: string; label: string }> = {
  cleared:   { tone: "bg-risk-low-bg text-risk-low border-risk-low/20",                dot: "bg-risk-low",      label: "Cleared" },
  flagged:   { tone: "bg-risk-medium-bg text-risk-medium border-risk-medium/20",       dot: "bg-risk-medium",   label: "Flagged" },
  reviewing: { tone: "bg-status-info/10 text-status-info border-status-info/20",      dot: "bg-status-info",   label: "Reviewing" },
  blocked:   { tone: "bg-risk-critical-bg text-risk-critical border-risk-critical/30", dot: "bg-risk-critical", label: "Blocked" },
};

export function TxStatusPill({ status, className }: { status: TxStatus; className?: string }) {
  const s = TX_TONE[status];
  return <StatusBadge label={s.label} toneClass={s.tone} dotClass={s.dot} className={className} />;
}
