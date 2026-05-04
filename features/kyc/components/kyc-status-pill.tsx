import { StatusBadge } from "@/components/ui/status-badge";
import type { KycStatus } from "@/types";

const KYC_TONE: Record<KycStatus, { tone: string; dot: string; label: string }> = {
  pending:   { tone: "bg-status-info/10 text-status-info border-status-info/20",                            dot: "bg-status-info",   label: "Pending" },
  in_review: { tone: "bg-brand-50 text-brand-700 dark:text-brand-500 border-brand-500/20",                  dot: "bg-brand-500",     label: "In review" },
  approved:  { tone: "bg-risk-low-bg text-risk-low border-risk-low/20",                                     dot: "bg-risk-low",      label: "Approved" },
  rejected:  { tone: "bg-risk-critical-bg text-risk-critical border-risk-critical/30",                      dot: "bg-risk-critical", label: "Rejected" },
  expired:   { tone: "bg-risk-medium-bg text-risk-medium border-risk-medium/20",                            dot: "bg-risk-medium",   label: "Expired" },
};

export function KycStatusPill({ status, className }: { status: KycStatus; className?: string }) {
  const s = KYC_TONE[status];
  return <StatusBadge label={s.label} toneClass={s.tone} dotClass={s.dot} className={className} />;
}
