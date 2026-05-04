"use client";

import { motion } from "framer-motion";
import { Cpu, Activity, AlertTriangle, Clock, Target, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/states/skeleton";
import { useRiskOverview } from "../hooks/use-risk-scoring";
import { formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function ModelPerformanceCard() {
  const { data, isLoading } = useRiskOverview();
  if (isLoading || !data) return <Skeleton className="h-44 w-full" />;
  const m = data.metrics;
  const driftWarn = m.driftScore > 0.25;

  const metrics: Array<{
    label: string;
    value: string;
    icon: LucideIcon;
    tone: "default" | "good" | "warning";
  }> = [
    { label: "Precision", value: (m.precision * 100).toFixed(1) + "%", icon: Target, tone: "good" },
    { label: "Recall", value: (m.recall * 100).toFixed(1) + "%", icon: Target, tone: "default" },
    { label: "F1 score", value: m.f1.toFixed(3), icon: Activity, tone: "default" },
    { label: "AUC", value: m.auc.toFixed(3), icon: Activity, tone: "good" },
    { label: "FPR", value: (m.falsePositiveRate * 100).toFixed(1) + "%", icon: AlertTriangle, tone: "default" },
    { label: "Drift (PSI)", value: m.driftScore.toFixed(2), icon: AlertTriangle, tone: driftWarn ? "warning" : "default" },
    { label: "Predictions / 24h", value: formatNumber(m.predictionsLast24h, { compact: true }), icon: Zap, tone: "default" },
    { label: "Avg latency", value: m.avgLatencyMs + "ms", icon: Clock, tone: "default" },
  ];

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 gap-3">
        <div className="space-y-1">
          <CardTitle className="text-h3 flex items-center gap-2">
            <Cpu className="h-4 w-4 text-fg-muted" />
            {m.name}
          </CardTitle>
          <p className="text-sm text-fg-secondary">
            <span className="font-mono text-xs">{m.version}</span>{" "}
            <span className="text-fg-muted">·</span>{" "}
            Trained {formatDate(m.trainedAt)}
          </p>
        </div>
        {driftWarn && (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-risk-medium-bg text-risk-medium border border-risk-medium/20 text-xs font-medium">
            <AlertTriangle className="h-3 w-3" />
            Drift detected
          </span>
        )}
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {metrics.map((metric, i) => {
            const Icon = metric.icon;
            const toneClass =
              metric.tone === "good"
                ? "text-risk-low"
                : metric.tone === "warning"
                ? "text-risk-medium"
                : "text-fg";
            return (
              <motion.div
                key={metric.label}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: i * 0.04 }}
                className="rounded-lg border border-border-subtle bg-subtle/40 p-3"
              >
                <div className="flex items-center gap-1.5 text-xs text-fg-muted mb-1.5">
                  <Icon className="h-3 w-3" />
                  {metric.label}
                </div>
                <div className={cn("text-h3 tabular leading-none", toneClass)}>{metric.value}</div>
              </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
