import { cn } from "@/lib/utils";
import { RISK_TOKENS } from "@/lib/risk";
import type { Severity } from "@/types";

interface SeverityBadgeProps {
  severity: Severity;
  variant?: "chip" | "dot" | "solid";
  className?: string;
  pulse?: boolean;
}

const LABEL: Record<Severity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export function SeverityBadge({
  severity,
  variant = "chip",
  className,
  pulse = false,
}: SeverityBadgeProps) {
  const t = RISK_TOKENS[severity];

  if (variant === "dot") {
    return (
      <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", t.text, className)}>
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            t.dot,
            pulse && severity === "critical" && "animate-pulse-ring"
          )}
        />
        {LABEL[severity]}
      </span>
    );
  }

  if (variant === "solid") {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium text-fg-on-risk",
          t.dot,
          className
        )}
      >
        {LABEL[severity]}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium",
        t.chip,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", t.dot)} />
      {LABEL[severity]}
    </span>
  );
}
