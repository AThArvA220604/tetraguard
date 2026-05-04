"use client";

import {
  Line, LineChart, ResponsiveContainer, Tooltip as RechartsTooltip,
  XAxis, YAxis, CartesianGrid,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/states/skeleton";
import { useRiskOverview } from "../hooks/use-risk-scoring";

export function PerformanceTrendCard() {
  const { data, isLoading } = useRiskOverview();
  if (isLoading || !data) return <Skeleton className="h-72 w-full" />;

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader>
        <CardTitle className="text-h3">Performance trend</CardTitle>
        <CardDescription>Precision and recall over the last 14 days</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[220px] -ml-4 -mr-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.performanceTrend} margin={{ top: 12, right: 12, left: 12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgb(var(--border-subtle))" />
              <XAxis
                dataKey="date"
                tickFormatter={(v) =>
                  new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                }
                axisLine={false}
                tickLine={false}
                tick={{ fill: "rgb(var(--fg-muted))", fontSize: 11 }}
                minTickGap={32}
              />
              <YAxis
                domain={[0.7, 1]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "rgb(var(--fg-muted))", fontSize: 11 }}
                tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                width={40}
              />
              <RechartsTooltip
                cursor={{ stroke: "rgb(var(--border-default))", strokeDasharray: "3 3" }}
                content={<TrendTooltip />}
              />
              <Line
                type="monotone"
                dataKey="precision"
                stroke="rgb(var(--brand-500))"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
              <Line
                type="monotone"
                dataKey="recall"
                stroke="rgb(var(--risk-low))"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 flex items-center gap-5 text-xs">
          <span className="flex items-center gap-1.5 text-fg-secondary">
            <span className="h-2 w-2 rounded-full" style={{ background: "rgb(var(--brand-500))" }} />
            Precision
          </span>
          <span className="flex items-center gap-1.5 text-fg-secondary">
            <span className="h-2 w-2 rounded-full" style={{ background: "rgb(var(--risk-low))" }} />
            Recall
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function TrendTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const precision = payload.find((p: any) => p.dataKey === "precision")?.value;
  const recall = payload.find((p: any) => p.dataKey === "recall")?.value;
  return (
    <div className="rounded-md border border-border-subtle bg-overlay shadow-md px-3 py-2 text-xs">
      <p className="text-fg-muted mb-1.5">
        {new Date(label).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
      </p>
      <div className="space-y-1 tabular">
        <div className="flex justify-between gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            Precision
          </span>
          <span className="text-fg font-medium">{(precision * 100).toFixed(1)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-risk-low" />
            Recall
          </span>
          <span className="text-fg font-medium">{(recall * 100).toFixed(1)}%</span>
        </div>
      </div>
    </div>
  );
}
