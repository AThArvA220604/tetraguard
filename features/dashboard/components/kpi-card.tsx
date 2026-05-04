"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, ArrowDownRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sparkline } from "./sparkline";

interface KpiCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  delta?: { value: number; period: string };
  /** When true, a positive delta is GOOD (e.g. "Resolved"). Default: positive delta is BAD (e.g. "Open alerts"). */
  positiveIsGood?: boolean;
  tone?: "default" | "warning" | "danger" | "success";
  sparkline?: number[];
  index?: number;     // staggered entrance
}

const TONES = {
  default: "bg-surface border-border-subtle",
  warning: "bg-surface border-risk-medium/20",
  danger: "bg-surface border-risk-critical/20",
  success: "bg-surface border-risk-low/20",
} as const;

const ACCENT_DOT = {
  default: "",
  warning: "bg-risk-medium",
  danger: "bg-risk-critical",
  success: "bg-risk-low",
} as const;

export function KpiCard({
  label,
  value,
  icon: Icon,
  delta,
  positiveIsGood = false,
  tone = "default",
  sparkline,
  index = 0,
}: KpiCardProps) {
  const deltaIsPositive = delta ? delta.value >= 0 : false;
  const deltaIsGood = delta
    ? positiveIsGood
      ? deltaIsPositive
      : !deltaIsPositive
    : true;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.2), ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "group relative rounded-xl border p-5 transition-all hover:shadow-sm hover:border-border",
        TONES[tone]
      )}
    >
      {tone !== "default" && (
        <span className={cn("absolute top-3 right-3 h-1.5 w-1.5 rounded-full", ACCENT_DOT[tone])} />
      )}

      <div className="flex items-start justify-between mb-3">
        <p className="text-xs uppercase tracking-wide text-fg-muted font-medium">{label}</p>
        <div className="rounded-md bg-subtle p-1.5 text-fg-secondary">
          <Icon size={14} strokeWidth={2} />
        </div>
      </div>

      <p className="text-display tabular text-fg leading-none">{value}</p>

      <div className="mt-3 flex items-end justify-between gap-2">
        {delta ? (
          <div className="flex items-center gap-1.5 text-xs">
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium",
                deltaIsGood
                  ? "text-risk-low bg-risk-low-bg"
                  : "text-risk-critical bg-risk-critical-bg"
              )}
            >
              {deltaIsPositive ? (
                <ArrowUpRight size={11} strokeWidth={2.5} />
              ) : (
                <ArrowDownRight size={11} strokeWidth={2.5} />
              )}
              {Math.abs(delta.value).toFixed(1)}%
            </span>
            <span className="text-fg-muted">vs {delta.period}</span>
          </div>
        ) : (
          <span />
        )}
        {sparkline && (
          <div className="opacity-70 group-hover:opacity-100 transition-opacity">
            <Sparkline data={sparkline} positive={deltaIsGood} />
          </div>
        )}
      </div>
    </motion.div>
  );
}
