"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/states/skeleton";
import { useRiskOverview } from "../hooks/use-risk-scoring";
import { cn } from "@/lib/utils";
import type { FeatureImportance } from "../types";

const CATEGORY_TONE: Record<FeatureImportance["category"], string> = {
  Behavioral: "bg-brand-50 text-brand-700 dark:text-brand-500",
  Network: "bg-status-info/10 text-status-info",
  Geography: "bg-risk-medium-bg text-risk-medium",
  Velocity: "bg-risk-high-bg text-risk-high",
  Identity: "bg-subtle text-fg-secondary",
};

export function FeatureImportanceCard() {
  const { data, isLoading } = useRiskOverview();
  if (isLoading || !data) return <Skeleton className="h-96 w-full" />;
  const features = data.featureImportance;

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader>
        <CardTitle className="text-h3">Global feature importance</CardTitle>
        <CardDescription>
          Which signals the model relies on most across the portfolio
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {features.map((f, i) => (
          <motion.div
            key={f.name}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25, delay: i * 0.03 }}
            className="space-y-1.5"
          >
            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={cn(
                    "inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium shrink-0",
                    CATEGORY_TONE[f.category]
                  )}
                >
                  {f.category}
                </span>
                <span className="text-sm text-fg truncate" title={f.name}>{f.name}</span>
              </div>
              <span className="text-fg-secondary font-medium tabular shrink-0">
                {(f.importance * 100).toFixed(0)}
              </span>
            </div>
            <div className="relative h-1.5 rounded-full bg-subtle overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${f.importance * 100}%` }}
                transition={{ duration: 0.5, delay: i * 0.03, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-y-0 left-0 bg-brand-500 rounded-full"
              />
            </div>
            <p className="text-xs text-fg-muted leading-snug">{f.description}</p>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}
