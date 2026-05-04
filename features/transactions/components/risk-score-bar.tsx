import { bandFromScore, RISK_TOKENS } from "@/lib/risk";
import { cn } from "@/lib/utils";

interface RiskScoreBarProps {
  score: number;
  className?: string;
  showLabel?: boolean;
}

export function RiskScoreBar({ score, className, showLabel = true }: RiskScoreBarProps) {
  const band = bandFromScore(score);
  const tokens = RISK_TOKENS[band];

  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <div className="relative h-1.5 w-14 rounded-full bg-subtle overflow-hidden">
        <div
          className={cn("absolute inset-y-0 left-0 rounded-full", tokens.dot)}
          style={{ width: `${Math.max(2, Math.min(100, score))}%` }}
        />
      </div>
      {showLabel && (
        <span className={cn("text-xs font-medium tabular w-7", tokens.text)}>{score}</span>
      )}
    </div>
  );
}
