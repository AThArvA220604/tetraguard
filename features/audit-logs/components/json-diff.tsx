"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";

interface JsonDiffProps {
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
}

interface DiffRow {
  key: string;
  before?: unknown;
  after?: unknown;
  kind: "added" | "removed" | "changed" | "unchanged";
}

function buildDiff(
  before: Record<string, unknown> = {},
  after: Record<string, unknown> = {}
): DiffRow[] {
  const keys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)])).sort();
  return keys.map((key) => {
    const b = before[key];
    const a = after[key];
    const inB = key in before;
    const inA = key in after;
    if (!inB && inA) return { key, after: a, kind: "added" };
    if (inB && !inA) return { key, before: b, kind: "removed" };
    if (JSON.stringify(b) !== JSON.stringify(a)) return { key, before: b, after: a, kind: "changed" };
    return { key, before: b, after: a, kind: "unchanged" };
  });
}

function formatValue(v: unknown): string {
  if (v === null) return "null";
  if (v === undefined) return "—";
  if (typeof v === "string") return `"${v}"`;
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

export function JsonDiff({ before, after }: JsonDiffProps) {
  const rows = useMemo(() => buildDiff(before, after), [before, after]);

  if (rows.length === 0) {
    return <p className="text-xs text-fg-muted italic">No data captured</p>;
  }

  return (
    <div className="rounded-md border border-border-subtle bg-overlay/50 p-2 font-mono text-xs space-y-0.5">
      {rows.map((row) => {
        if (row.kind === "unchanged") {
          return (
            <div key={row.key} className="grid grid-cols-[120px_1fr] gap-2 text-fg-muted">
              <span className="truncate">{row.key}</span>
              <span className="truncate">{formatValue(row.before)}</span>
            </div>
          );
        }
        if (row.kind === "added") {
          return (
            <div
              key={row.key}
              className="grid grid-cols-[16px_120px_1fr] gap-1 px-1 rounded bg-risk-low-bg/50"
            >
              <span className="text-risk-low font-semibold">+</span>
              <span className="text-fg truncate">{row.key}</span>
              <span className="text-risk-low truncate">{formatValue(row.after)}</span>
            </div>
          );
        }
        if (row.kind === "removed") {
          return (
            <div
              key={row.key}
              className="grid grid-cols-[16px_120px_1fr] gap-1 px-1 rounded bg-risk-critical-bg/50"
            >
              <span className="text-risk-critical font-semibold">−</span>
              <span className="text-fg truncate">{row.key}</span>
              <span className="text-risk-critical truncate line-through">
                {formatValue(row.before)}
              </span>
            </div>
          );
        }
        // changed
        return (
          <div key={row.key} className="space-y-0.5">
            <div className="grid grid-cols-[16px_120px_1fr] gap-1 px-1 rounded bg-risk-critical-bg/40">
              <span className="text-risk-critical font-semibold">−</span>
              <span className="text-fg truncate">{row.key}</span>
              <span className="text-risk-critical truncate line-through">
                {formatValue(row.before)}
              </span>
            </div>
            <div className="grid grid-cols-[16px_120px_1fr] gap-1 px-1 rounded bg-risk-low-bg/40">
              <span className="text-risk-low font-semibold">+</span>
              <span className="text-fg truncate">{row.key}</span>
              <span className="text-risk-low truncate">{formatValue(row.after)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
