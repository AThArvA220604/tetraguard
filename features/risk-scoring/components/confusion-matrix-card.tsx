"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/states/skeleton";
import { useRiskOverview } from "../hooks/use-risk-scoring";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ConfusionMatrixCard() {
  const { data, isLoading } = useRiskOverview();
  if (isLoading || !data) return <Skeleton className="h-72 w-full" />;
  const cm = data.confusionMatrix;
  const total = cm.truePositives + cm.falsePositives + cm.trueNegatives + cm.falseNegatives;

  const cells = [
    { label: "True positives", value: cm.truePositives, kind: "tp", subtitle: "Correctly flagged" },
    { label: "False positives", value: cm.falsePositives, kind: "fp", subtitle: "Wrongly flagged" },
    { label: "False negatives", value: cm.falseNegatives, kind: "fn", subtitle: "Missed" },
    { label: "True negatives", value: cm.trueNegatives, kind: "tn", subtitle: "Correctly cleared" },
  ];

  const cellStyle = (kind: string) => {
    if (kind === "tp") return "bg-risk-low-bg text-risk-low border-risk-low/20";
    if (kind === "fp") return "bg-risk-medium-bg text-risk-medium border-risk-medium/20";
    if (kind === "fn") return "bg-risk-critical-bg text-risk-critical border-risk-critical/30";
    return "bg-subtle text-fg-secondary border-border-subtle";
  };

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader>
        <CardTitle className="text-h3">Confusion matrix</CardTitle>
        <CardDescription>Classifier outcomes over the last 30 days</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2">
          {cells.map((c) => (
            <div
              key={c.kind}
              className={cn(
                "rounded-lg border p-3.5",
                cellStyle(c.kind)
              )}
            >
              <p className="text-xs font-medium uppercase tracking-wide opacity-80">{c.label}</p>
              <p className="text-display tabular leading-none mt-1">
                {formatNumber(c.value, { compact: c.value > 10_000 })}
              </p>
              <p className="text-[11px] mt-1 opacity-70">
                {c.subtitle} · {((c.value / total) * 100).toFixed(2)}%
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t border-border-subtle text-xs text-fg-muted leading-relaxed">
          <span className="font-medium text-fg">Reading this:</span> the platform correctly clears
          the vast majority of legitimate activity (true negatives) and catches{" "}
          <span className="text-risk-low font-medium">
            {((cm.truePositives / (cm.truePositives + cm.falseNegatives)) * 100).toFixed(1)}%
          </span>{" "}
          of true suspicious activity (recall). False negatives — missed real cases — are the
          highest-cost error in AML and are tracked closely.
        </div>
      </CardContent>
    </Card>
  );
}
