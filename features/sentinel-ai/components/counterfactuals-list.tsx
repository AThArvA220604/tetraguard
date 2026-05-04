"use client";

import { motion } from "framer-motion";
import { ArrowRight, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { bandFromScore, RISK_TOKENS } from "@/lib/risk";
import type { Counterfactual } from "../types";

export function CounterfactualsList({
  counterfactuals,
  currentScore,
}: {
  counterfactuals: Counterfactual[];
  currentScore: number;
}) {
  return (
    <div className="space-y-3">
      {counterfactuals.map((cf, i) => {
        const newBand = bandFromScore(cf.newScore);
        const newTokens = RISK_TOKENS[newBand];

        return (
          <motion.div
            key={cf.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: i * 0.05 }}
            className="rounded-lg border border-border-subtle bg-surface p-3.5"
          >
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-md bg-risk-low-bg text-risk-low flex items-center justify-center shrink-0">
                <TrendingDown className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-fg leading-snug">
                  {cf.description}
                </p>
                <p className="text-xs text-fg-secondary mt-0.5 leading-snug">{cf.ifChanged}</p>

                {/* Score transition */}
                <div className="mt-3 flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-subtle">
                    <span className="text-fg-muted">Current</span>
                    <span className="tabular font-medium text-fg">{currentScore}</span>
                  </span>
                  <ArrowRight className="h-3 w-3 text-fg-muted" />
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md",
                      newTokens.chip
                    )}
                  >
                    <span>New</span>
                    <span className="tabular font-medium">{cf.newScore}</span>
                  </span>
                  <span className="text-risk-low tabular ml-auto font-medium">
                    {cf.delta}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
