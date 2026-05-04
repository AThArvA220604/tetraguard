"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/states/skeleton";
import { useRiskOverview } from "../hooks/use-risk-scoring";
import { RISK_TOKENS } from "@/lib/risk";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ScoreDistributionCard() {
  const { data, isLoading } = useRiskOverview();
  if (isLoading || !data) return <Skeleton className="h-72 w-full" />;
  const buckets = data.scoreDistribution;
  const total = buckets.reduce((s, b) => s + b.count, 0);

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader>
        <CardTitle className="text-h3">Score distribution</CardTitle>
        <CardDescription>
          {formatNumber(total)} customers scored in the last 24 hours
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Stacked bar */}
        <div className="flex h-8 rounded-md overflow-hidden border border-border-subtle">
          {buckets.map((b, i) => {
            const tokens = RISK_TOKENS[b.band];
            return (
              <motion.div
                key={b.band}
                initial={{ width: 0 }}
                animate={{ width: `${b.pctOfTotal}%` }}
                transition={{ duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                className={cn("relative flex items-center justify-center", tokens.dot)}
                title={`${b.band}: ${b.count.toLocaleString()} (${b.pctOfTotal.toFixed(2)}%)`}
              >
                {b.pctOfTotal >= 6 && (
                  <span className="text-[10px] font-medium text-fg-on-risk tabular">
                    {b.pctOfTotal.toFixed(1)}%
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Legend rows */}
        <div className="grid grid-cols-2 gap-2">
          {buckets.map((b) => {
            const tokens = RISK_TOKENS[b.band];
            return (
              <div
                key={b.band}
                className="flex items-center justify-between gap-3 p-2 rounded-md border border-border-subtle"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={cn("h-2 w-2 rounded-full shrink-0", tokens.dot)} />
                  <div className="min-w-0">
                    <p className={cn("text-xs font-medium capitalize", tokens.text)}>{b.band}</p>
                    <p className="text-[11px] text-fg-muted">
                      {b.range[0]}–{b.range[1]}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-fg tabular">
                    {formatNumber(b.count, { compact: true })}
                  </p>
                  <p className="text-[11px] text-fg-muted tabular">
                    {b.pctOfTotal.toFixed(2)}%
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
