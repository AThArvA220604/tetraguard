"use client";

import { CheckCircle2, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/states/empty-state";
import { MatchCard } from "./match-card";
import { formatDate } from "@/lib/format";
import type { ScreeningResult } from "../types";

export function ScreeningResultPanel({ result }: { result: ScreeningResult }) {
  const matchCount = result.matches.length;
  const criticalCount = result.matches.filter(
    (m) => m.matchScore >= 85 && m.outcome !== "false_match"
  ).length;

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <CardTitle className="text-h3 flex items-center gap-2">
              {matchCount === 0 ? (
                <span className="inline-flex items-center gap-1.5 text-risk-low">
                  <CheckCircle2 className="h-4 w-4" />
                  No matches
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-risk-high">
                  <AlertTriangle className="h-4 w-4" />
                  {matchCount} potential {matchCount === 1 ? "match" : "matches"}
                </span>
              )}
            </CardTitle>
            <CardDescription className="mt-1">
              Screened <span className="text-fg font-medium">{result.input.fullName}</span>
              {result.input.countryCode && ` · ${result.input.countryCode}`}
              {" · "}
              <span className="tabular">{result.durationMs}ms</span>
              {" · "}
              {formatDate(result.screenedAt, { withTime: true })}
            </CardDescription>
          </div>
          {criticalCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-risk-critical-bg text-risk-critical border border-risk-critical/30 text-xs font-medium shrink-0">
              <AlertTriangle className="h-3 w-3" />
              {criticalCount} high-confidence
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {matchCount === 0 ? (
          <div className="rounded-lg border border-risk-low/20 bg-risk-low-bg/40 p-6 text-center">
            <CheckCircle2 className="h-8 w-8 text-risk-low mx-auto mb-2" strokeWidth={1.5} />
            <p className="text-sm font-medium text-fg">Customer cleared</p>
            <p className="text-xs text-fg-secondary mt-1 max-w-sm mx-auto">
              No matches found across OFAC SDN, UN Consolidated, EU FSL, UK HMT, PEP, or
              Adverse Media lists. Re-screening will occur on a 24-hour cycle.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {result.matches.map((match, i) => (
              <MatchCard key={match.id} match={match} resultId={result.id} index={i} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
