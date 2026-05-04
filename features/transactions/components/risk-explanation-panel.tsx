"use client";

import { motion } from "framer-motion";
import { ShieldAlert, ShieldCheck, Sparkles, AlertCircle } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { seedQueries } from "@/lib/seed";
import { cn } from "@/lib/utils";
import type { RuleHit } from "@/lib/aml/rule-engine";

const CATEGORY_TONE: Record<RuleHit["category"], string> = {
  structuring: "bg-risk-critical-bg text-risk-critical border-risk-critical/30",
  velocity: "bg-risk-high-bg text-risk-high border-risk-high/20",
  geography: "bg-risk-medium-bg text-risk-medium border-risk-medium/20",
  behavioral: "bg-status-info/10 text-status-info border-status-info/20",
  sanctions: "bg-risk-critical-bg text-risk-critical border-risk-critical/30",
};

const CATEGORY_LABEL: Record<RuleHit["category"], string> = {
  structuring: "Structuring",
  velocity: "Velocity",
  geography: "Geography",
  behavioral: "Behavioral",
  sanctions: "Sanctions",
};

interface RiskExplanationPanelProps {
  txId: string;
}

export function RiskExplanationPanel({ txId }: RiskExplanationPanelProps) {
  const scored = seedQueries.scoreForTx(txId);

  // No rule hits at all — show a "cleared" empty state. This matters so the
  // panel doesn't disappear silently for cleared transactions; instead it
  // says "no rules fired" which is itself useful information.
  if (!scored || scored.hits.length === 0) {
    return (
      <Card className="bg-surface border-border-subtle">
        <CardHeader>
          <CardTitle className="text-h3 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-risk-low" />
            Why this score?
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-risk-low/20 bg-risk-low-bg/40 p-4 text-center">
            <ShieldCheck className="h-7 w-7 text-risk-low mx-auto mb-2" strokeWidth={1.5} />
            <p className="text-sm font-medium text-fg">No rules fired</p>
            <p className="text-xs text-fg-secondary mt-1 max-w-sm mx-auto">
              This transaction was evaluated against all 8 active AML rules and none triggered. It cleared automatically.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Compute total contribution for the bar normalization
  const totalWeight = scored.hits.reduce((s, h) => s + h.weight, 0);
  const sortedHits = scored.hits.slice().sort((a, b) => b.weight - a.weight);

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-h3 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-risk-medium" />
            Why this score?
          </CardTitle>
          <CardDescription>
            {scored.hits.length} {scored.hits.length === 1 ? "rule" : "rules"} fired,
            contributing <span className="font-medium text-fg tabular">{totalWeight}</span> points
            to the risk score
          </CardDescription>
        </div>
        <Link href={`/sentinel/explain/insight_${txId}`}>
          <Button variant="outline" size="sm">
            <Sparkles className="h-3.5 w-3.5 mr-1.5 text-brand-500" />
            AI explanation
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="space-y-3">
        {sortedHits.map((hit, i) => (
          <RuleHitCard key={hit.ruleId + i} hit={hit} maxWeight={sortedHits[0].weight} index={i} />
        ))}

        {/* Score breakdown */}
        <div className="pt-3 mt-2 border-t border-border-subtle">
          <div className="flex items-center justify-between text-xs">
            <span className="text-fg-muted">Total rule contribution</span>
            <span className="font-medium text-fg tabular">{totalWeight} / 100</span>
          </div>
          <div className="mt-1.5 h-1.5 bg-subtle rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, totalWeight)}%` }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                "h-full rounded-full",
                totalWeight >= 80 ? "bg-risk-critical" :
                totalWeight >= 50 ? "bg-risk-high" :
                totalWeight >= 25 ? "bg-risk-medium" :
                                    "bg-risk-low"
              )}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RuleHitCard({ hit, maxWeight, index }: { hit: RuleHit; maxWeight: number; index: number }) {
  const widthPct = (hit.weight / Math.max(maxWeight, 1)) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, x: -4 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, delay: index * 0.05 }}
      className="rounded-lg border border-border-subtle bg-subtle/30 p-3.5"
    >
      <div className="flex items-start justify-between gap-3 mb-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span
            className={cn(
              "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium border",
              CATEGORY_TONE[hit.category]
            )}
          >
            {CATEGORY_LABEL[hit.category]}
          </span>
          <code className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-overlay text-fg-muted shrink-0">
            {hit.ruleId}
          </code>
          <span className="text-sm font-medium text-fg">{hit.ruleName}</span>
        </div>
        <span className="text-sm font-semibold tabular text-risk-high shrink-0">
          +{hit.weight}
        </span>
      </div>

      {/* Weight bar */}
      <div className="mb-2.5 h-1 bg-subtle rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${widthPct}%` }}
          transition={{ duration: 0.4, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="h-full bg-risk-high/70 rounded-full"
        />
      </div>

      {/* Detail explanation */}
      <p className="text-xs text-fg-secondary leading-relaxed mb-3">{hit.detail}</p>

      {/* Evidence chips */}
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(hit.evidence).map(([key, value]) => (
          <span
            key={key}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface border border-border-subtle text-[10px]"
          >
            <span className="text-fg-muted">{key}:</span>
            <span className="font-mono font-medium text-fg">
              {typeof value === "number" && key.toLowerCase().includes("amount")
                ? `$${value.toLocaleString()}`
                : String(value)}
            </span>
          </span>
        ))}
      </div>
    </motion.div>
  );
}
