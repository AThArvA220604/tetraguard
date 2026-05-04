import type { RiskBand } from "@/types";

/**
 * Single source of truth for risk score banding.
 * Used by badges, heatmaps, charts, alert sorting — anywhere risk is shown.
 */
export const RISK_BANDS: Record<RiskBand, { label: string; min: number; max: number }> = {
  low: { label: "Low", min: 0, max: 24 },
  medium: { label: "Medium", min: 25, max: 49 },
  high: { label: "High", min: 50, max: 74 },
  critical: { label: "Critical", min: 75, max: 100 },
};

export function bandFromScore(score: number): RiskBand {
  if (score >= 75) return "critical";
  if (score >= 50) return "high";
  if (score >= 25) return "medium";
  return "low";
}

/**
 * Tailwind classes per band — composed for badges, dots, bars.
 * Keep these in ONE place; never inline `bg-red-500` in components for risk.
 */
export const RISK_TOKENS: Record<
  RiskBand,
  { dot: string; text: string; bg: string; ring: string; chip: string; border: string; chartFill: string }
> = {
  low: {
    dot: "bg-risk-low",
    text: "text-risk-low",
    bg: "bg-risk-low-bg",
    ring: "ring-risk-low/20",
    border: "border-risk-low/30",
    chip: "bg-risk-low-bg text-risk-low border border-risk-low/20",
    chartFill: "rgb(var(--risk-low))",
  },
  medium: {
    dot: "bg-risk-medium",
    text: "text-risk-medium",
    bg: "bg-risk-medium-bg",
    ring: "ring-risk-medium/20",
    border: "border-risk-medium/30",
    chip: "bg-risk-medium-bg text-risk-medium border border-risk-medium/20",
    chartFill: "rgb(var(--risk-medium))",
  },
  high: {
    dot: "bg-risk-high",
    text: "text-risk-high",
    bg: "bg-risk-high-bg",
    ring: "ring-risk-high/20",
    border: "border-risk-high/30",
    chip: "bg-risk-high-bg text-risk-high border border-risk-high/20",
    chartFill: "rgb(var(--risk-high))",
  },
  critical: {
    dot: "bg-risk-critical",
    text: "text-risk-critical",
    bg: "bg-risk-critical-bg",
    ring: "ring-risk-critical/20",
    border: "border-risk-critical/30",
    chip: "bg-risk-critical-bg text-risk-critical border border-risk-critical/30",
    chartFill: "rgb(var(--risk-critical))",
  },
};

export const SEVERITY_ORDER: Record<RiskBand, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};
