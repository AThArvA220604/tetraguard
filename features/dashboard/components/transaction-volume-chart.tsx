"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/states/skeleton";
import { useTransactionVolume } from "../hooks/use-dashboard";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { VolumeRange } from "../types";

const RANGES: { value: VolumeRange; label: string }[] = [
  { value: "24h", label: "24h" },
  { value: "7d", label: "7d" },
  { value: "30d", label: "30d" },
  { value: "90d", label: "90d" },
];

export function TransactionVolumeChart() {
  const [range, setRange] = useState<VolumeRange>("7d");
  const { data, isLoading } = useTransactionVolume(range);

  const total = data?.reduce((sum, p) => sum + p.total, 0) ?? 0;
  const flagged = data?.reduce((sum, p) => sum + p.flagged, 0) ?? 0;
  const flaggedPct = total > 0 ? (flagged / total) * 100 : 0;

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="text-h3">Transaction volume</CardTitle>
          <CardDescription>
            <span className="tabular text-fg">{formatNumber(total, { compact: true })}</span>{" "}
            processed ·{" "}
            <span className="tabular text-fg">{formatNumber(flagged, { compact: true })}</span>{" "}
            flagged ({flaggedPct.toFixed(2)}%)
          </CardDescription>
        </div>
        <RangeSelector value={range} onChange={setRange} />
      </CardHeader>
      <CardContent>
        {isLoading || !data ? (
          <Skeleton className="w-full h-[260px]" />
        ) : (
          <div className="h-[260px] -ml-4 -mr-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 12, right: 12, left: 12, bottom: 0 }}>
                <defs>
                  <linearGradient id="vol-total" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgb(var(--brand-500))" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="rgb(var(--brand-500))" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="vol-flagged" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgb(var(--risk-critical))" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="rgb(var(--risk-critical))" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgb(var(--border-subtle))"
                />
                <XAxis
                  dataKey="ts"
                  tickFormatter={(v) => formatTick(v, range)}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "rgb(var(--fg-muted))", fontSize: 11 }}
                  minTickGap={24}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "rgb(var(--fg-muted))", fontSize: 11 }}
                  tickFormatter={(v) => formatNumber(v, { compact: true })}
                  width={48}
                />
                <RechartsTooltip
                  cursor={{ stroke: "rgb(var(--border-default))", strokeWidth: 1, strokeDasharray: "3 3" }}
                  content={<VolumeTooltip />}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="rgb(var(--brand-500))"
                  strokeWidth={2}
                  fill="url(#vol-total)"
                  activeDot={{ r: 4, strokeWidth: 0 }}
                />
                <Area
                  type="monotone"
                  dataKey="flagged"
                  stroke="rgb(var(--risk-critical))"
                  strokeWidth={2}
                  fill="url(#vol-flagged)"
                  activeDot={{ r: 4, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-border-subtle flex items-center gap-6 text-xs">
          <LegendDot color="rgb(var(--brand-500))" label="Total volume" />
          <LegendDot color="rgb(var(--risk-critical))" label="Flagged" />
        </div>
      </CardContent>
    </Card>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-fg-secondary">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

function RangeSelector({ value, onChange }: { value: VolumeRange; onChange: (v: VolumeRange) => void }) {
  return (
    <div className="inline-flex items-center rounded-md border border-border-subtle bg-subtle p-0.5">
      {RANGES.map((r) => (
        <button
          key={r.value}
          onClick={() => onChange(r.value)}
          className={cn(
            "px-2.5 h-7 text-xs font-medium rounded-[5px] transition-colors",
            value === r.value
              ? "bg-surface text-fg shadow-xs"
              : "text-fg-muted hover:text-fg"
          )}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

function VolumeTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const total = payload.find((p: any) => p.dataKey === "total")?.value ?? 0;
  const flagged = payload.find((p: any) => p.dataKey === "flagged")?.value ?? 0;
  const pct = total > 0 ? ((flagged / total) * 100).toFixed(2) : "0";

  return (
    <div className="rounded-md border border-border-subtle bg-overlay shadow-md px-3 py-2 text-xs">
      <p className="text-fg-muted mb-1.5">
        {new Date(label).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric" })}
      </p>
      <div className="space-y-1 tabular">
        <div className="flex justify-between gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            Total
          </span>
          <span className="text-fg font-medium">{formatNumber(total)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-risk-critical" />
            Flagged
          </span>
          <span className="text-fg font-medium">{formatNumber(flagged)}</span>
        </div>
        <div className="flex justify-between gap-4 pt-1 border-t border-border-subtle text-fg-muted">
          <span>Flag rate</span>
          <span>{pct}%</span>
        </div>
      </div>
    </div>
  );
}

function formatTick(iso: string, range: VolumeRange): string {
  const d = new Date(iso);
  if (range === "24h") return d.toLocaleTimeString("en-US", { hour: "numeric" });
  if (range === "7d") return d.toLocaleDateString("en-US", { weekday: "short" });
  if (range === "30d") return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
