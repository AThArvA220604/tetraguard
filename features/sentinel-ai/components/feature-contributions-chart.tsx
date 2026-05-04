"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { FeatureContribution } from "../types";

export function FeatureContributionsChart({
  contributions,
}: {
  contributions: FeatureContribution[];
}) {
  // Find max absolute weight for normalization
  const maxAbs = Math.max(...contributions.map((c) => Math.abs(c.weight)), 0.01);

  // Sort by absolute weight, descending
  const sorted = [...contributions].sort(
    (a, b) => Math.abs(b.weight) - Math.abs(a.weight)
  );

  return (
    <div className="space-y-2.5">
      {sorted.map((c, i) => {
        const widthPct = (Math.abs(c.weight) / maxAbs) * 100;
        const isPositive = c.weight > 0;

        return (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25, delay: i * 0.04 }}
            className="space-y-1"
          >
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-medium text-fg truncate">{c.feature}</span>
              <span className="text-fg-muted font-mono shrink-0">
                {typeof c.value === "number" ? c.value.toFixed(2) : c.value}
              </span>
            </div>

            {/* Bar — bidirectional from center */}
            <div className="relative h-5 flex items-center">
              {/* Center line */}
              <span className="absolute left-1/2 top-0 bottom-0 w-px bg-border-subtle" />

              {/* Bar */}
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${widthPct / 2}%` }}
                transition={{ duration: 0.5, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                className={cn(
                  "absolute top-0.5 bottom-0.5 rounded-sm flex items-center",
                  isPositive
                    ? "left-1/2 bg-risk-high/80 justify-end pr-1.5"
                    : "right-1/2 bg-risk-low/80 justify-start pl-1.5"
                )}
              >
                <span className="text-[10px] font-medium text-white tabular">
                  {isPositive ? "+" : ""}
                  {c.weight.toFixed(2)}
                </span>
              </motion.div>
            </div>

            <p className="text-xs text-fg-muted leading-snug">{c.explanation}</p>
          </motion.div>
        );
      })}

      {/* Legend */}
      <div className="flex items-center justify-between pt-3 mt-2 border-t border-border-subtle text-xs text-fg-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-sm bg-risk-low/80" />
          Pulls toward legitimate
        </span>
        <span className="inline-flex items-center gap-1.5">
          Pushes toward fraud
          <span className="h-2 w-3 rounded-sm bg-risk-high/80" />
        </span>
      </div>
    </div>
  );
}
