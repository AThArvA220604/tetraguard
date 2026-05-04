"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/states/skeleton";
import { useRiskMatrix } from "../hooks/use-dashboard";
import { cn } from "@/lib/utils";
import type { RiskMatrixCell } from "../types";

/** Map score → background utility class. Single source of truth for cell intensity. */
function intensityClass(score: number): string {
  if (score >= 75) return "bg-risk-critical text-fg-on-risk";
  if (score >= 60) return "bg-risk-critical/75 text-fg-on-risk";
  if (score >= 45) return "bg-risk-high/75 text-fg-on-risk";
  if (score >= 30) return "bg-risk-medium/70 text-fg";
  if (score >= 15) return "bg-risk-low/55 text-fg-on-risk";
  return "bg-subtle text-fg-muted";
}

export function RiskHeatmap() {
  const { data, isLoading } = useRiskMatrix();
  const [hovered, setHovered] = useState<RiskMatrixCell | null>(null);

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="text-h3">Risk concentration</CardTitle>
          <CardDescription>
            Geography × typology · intensity reflects active risk score
          </CardDescription>
        </div>
        <Legend />
      </CardHeader>
      <CardContent>
        {isLoading || !data ? (
          <Skeleton className="w-full h-[280px]" />
        ) : (
          <TooltipProvider delayDuration={150}>
            <div
              className="grid gap-1"
              style={{
                gridTemplateColumns: `minmax(120px, 140px) repeat(${data.typologies.length}, minmax(0, 1fr))`,
              }}
            >
              {/* Header row */}
              <div />
              {data.typologies.map((t) => (
                <div
                  key={t}
                  className="text-xs text-fg-muted font-medium px-2 py-1.5 truncate text-center"
                  title={t}
                >
                  {t}
                </div>
              ))}

              {/* Body */}
              {data.geographies.map((geo, rowIdx) => (
                <HeatmapRow
                  key={geo}
                  geo={geo}
                  typologies={data.typologies}
                  cells={data.cells}
                  rowIdx={rowIdx}
                  onHover={setHovered}
                />
              ))}
            </div>
          </TooltipProvider>
        )}

        {/* Footer summary */}
        {data && (
          <div className="mt-4 pt-4 border-t border-border-subtle flex items-center justify-between text-xs text-fg-muted">
            <span>
              {data.cells.filter((c) => c.score >= 60).length} high-risk concentrations identified
            </span>
            <Link href="/alerts" className="text-brand-600 dark:text-brand-500 hover:underline">
              View related alerts →
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function HeatmapRow({
  geo,
  typologies,
  cells,
  rowIdx,
  onHover,
}: {
  geo: string;
  typologies: string[];
  cells: RiskMatrixCell[];
  rowIdx: number;
  onHover: (c: RiskMatrixCell | null) => void;
}) {
  return (
    <>
      <div className="text-sm text-fg-secondary px-2 py-2 truncate self-center" title={geo}>
        {geo}
      </div>
      {typologies.map((t, colIdx) => {
        const cell = cells.find((c) => c.geography === geo && c.typology === t);
        if (!cell) return <div key={t} />;
        return (
          <Tooltip key={t}>
            <TooltipTrigger asChild>
              <motion.button
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  duration: 0.18,
                  delay: Math.min((rowIdx + colIdx) * 0.012, 0.25),
                }}
                onMouseEnter={() => onHover(cell)}
                onMouseLeave={() => onHover(null)}
                className={cn(
                  "h-9 rounded-md text-xs font-medium tabular cursor-pointer",
                  "transition-all hover:ring-2 hover:ring-brand-500 hover:ring-offset-1 hover:ring-offset-surface focus:outline-none focus:ring-2 focus:ring-brand-500",
                  intensityClass(cell.score)
                )}
                aria-label={`${geo}, ${t}: risk score ${cell.score}`}
              >
                {cell.score > 0 ? cell.score : ""}
              </motion.button>
            </TooltipTrigger>
            <TooltipContent>
              <div className="text-xs space-y-0.5">
                <p className="font-medium text-fg">
                  {geo} · {t}
                </p>
                <p className="text-fg-secondary">
                  Risk score <span className="text-fg tabular">{cell.score}</span> · {cell.alertCount}{" "}
                  active {cell.alertCount === 1 ? "alert" : "alerts"}
                </p>
              </div>
            </TooltipContent>
          </Tooltip>
        );
      })}
    </>
  );
}

function Legend() {
  return (
    <div className="flex items-center gap-2 text-xs text-fg-muted">
      <span>Low</span>
      <div className="flex gap-0.5">
        <span className="h-3 w-4 rounded-sm bg-subtle" />
        <span className="h-3 w-4 rounded-sm bg-risk-low/55" />
        <span className="h-3 w-4 rounded-sm bg-risk-medium/70" />
        <span className="h-3 w-4 rounded-sm bg-risk-high/75" />
        <span className="h-3 w-4 rounded-sm bg-risk-critical" />
      </div>
      <span>Critical</span>
    </div>
  );
}
