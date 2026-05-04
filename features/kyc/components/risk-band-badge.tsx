import { cn } from "@/lib/utils";
import { RISK_TOKENS } from "@/lib/risk";
import type { RiskBand } from "@/types";

const LABEL: Record<RiskBand, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export function RiskBandBadge({
  band,
  score,
  className,
}: {
  band: RiskBand;
  score?: number;
  className?: string;
}) {
  const t = RISK_TOKENS[band];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium", t.chip, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", t.dot)} />
      {LABEL[band]}
      {typeof score === "number" && <span className="tabular text-[11px] opacity-80">· {score}</span>}
    </span>
  );
}
