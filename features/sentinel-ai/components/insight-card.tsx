"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ChevronDown, ArrowUpRight, Users, FileSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SeverityBadge } from "@/features/alerts";
import { formatRelativeTime } from "@/lib/format";
import { RISK_TOKENS } from "@/lib/risk";
import { cn } from "@/lib/utils";
import type { SentinelInsight } from "../types";

export function InsightCard({ insight, index = 0 }: { insight: SentinelInsight; index?: number }) {
  const [expanded, setExpanded] = useState(false);
  const accent = RISK_TOKENS[insight.severity];

  return (
    <motion.article
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: index * 0.05 }}
      className={cn(
        "relative rounded-xl border bg-surface p-5 transition-all hover:border-border",
        accent.border
      )}
    >
      {/* Severity rail */}
      <span
        className={cn(
          "absolute left-0 top-4 bottom-4 w-0.5 rounded-r-full",
          accent.dot,
          insight.severity === "critical" && "animate-pulse-ring"
        )}
      />

      <div className="pl-3">
        {/* Top meta */}
        <div className="flex items-center gap-2 flex-wrap text-xs text-fg-muted mb-2">
          <span className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-500 font-medium">
            <Sparkles className="h-3 w-3" />
            SentinelX
          </span>
          <span>·</span>
          <SeverityBadge severity={insight.severity} variant="dot" />
          <span>·</span>
          <span className="font-medium text-fg-secondary">{insight.typology}</span>
          <span>·</span>
          <span className="tabular">{insight.confidence}% confidence</span>
          <span>·</span>
          <time className="tabular">{formatRelativeTime(insight.createdAt)}</time>
        </div>

        {/* Headline */}
        <h3 className="text-h3 text-fg leading-snug mb-1.5">{insight.headline}</h3>

        {/* Description */}
        <p className="text-sm text-fg-secondary leading-relaxed">{insight.description}</p>

        {/* Stats strip */}
        <div className="flex items-center gap-5 mt-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-fg-secondary">
            <Users className="h-3.5 w-3.5 text-fg-muted" />
            <span className="tabular">{insight.affectedEntityCount}</span>
            {insight.affectedEntityCount === 1 ? "entity" : "entities"} affected
          </span>
          <span className="inline-flex items-center gap-1.5 text-fg-secondary">
            <FileSearch className="h-3.5 w-3.5 text-fg-muted" />
            <span className="tabular">{insight.evidenceCount}</span> evidence items
          </span>
          {insight.relatedAlertIds.length > 0 && (
            <span className="text-fg-secondary">
              <span className="tabular">{insight.relatedAlertIds.length}</span> linked alert
              {insight.relatedAlertIds.length === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {/* Reasons (collapsible) */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-fg-secondary hover:text-fg transition-colors"
        >
          <ChevronDown
            size={12}
            className={cn("transition-transform", expanded && "rotate-180")}
          />
          {expanded ? "Hide" : "Show"} feature contributions
        </button>

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-3 space-y-2">
                {insight.reasons.map((r) => (
                  <div
                    key={r.id}
                    className="grid grid-cols-[80px_1fr] gap-3 items-baseline text-xs"
                  >
                    <span
                      className={cn(
                        "tabular font-medium text-right shrink-0",
                        r.weight > 0 ? "text-risk-high" : "text-risk-low"
                      )}
                    >
                      {r.weight > 0 ? "+" : ""}
                      {r.weight.toFixed(2)}
                    </span>
                    <p className="text-fg-secondary leading-snug">
                      <span className="font-medium text-fg">{r.feature}:</span> {r.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Actions */}
        <div className="mt-5 pt-4 border-t border-border-subtle flex items-center justify-between">
          <span className="text-xs text-fg-muted">
            Model{" "}
            <span className="font-mono text-fg-secondary">{insight.modelVersion}</span>
          </span>
          <div className="flex items-center gap-2">
            <Link href={`/sentinel/explain/${insight.id}`}>
              <Button variant="outline" size="sm">
                <Sparkles className="h-3.5 w-3.5 mr-1.5 text-brand-500" />
                Explain
              </Button>
            </Link>
            {insight.relatedAlertIds[0] && (
              <Link href={`/alerts/${insight.relatedAlertIds[0]}`}>
                <Button size="sm" className="bg-brand-500 hover:bg-brand-600 text-white">
                  Investigate
                  <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
