"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Clock, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SimilarCase } from "../types";

const OUTCOME_CONFIG = {
  true_positive: {
    icon: CheckCircle2,
    label: "True positive",
    tone: "text-risk-critical bg-risk-critical-bg border-risk-critical/20",
  },
  false_positive: {
    icon: XCircle,
    label: "False positive",
    tone: "text-fg-muted bg-subtle border-border-subtle",
  },
  pending: {
    icon: Clock,
    label: "Pending",
    tone: "text-status-info bg-status-info/10 border-status-info/20",
  },
};

export function SimilarCasesList({ cases }: { cases: SimilarCase[] }) {
  return (
    <div className="space-y-2">
      {cases.map((c, i) => {
        const config = OUTCOME_CONFIG[c.outcome];
        const Icon = config.icon;

        return (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: i * 0.05 }}
          >
            <Link
              href={`/cases/${c.id}`}
              className="group flex items-start gap-3 p-3 rounded-lg border border-border-subtle bg-surface hover:border-border transition-colors"
            >
              {/* Similarity ring */}
              <div className="relative shrink-0 h-10 w-10 flex items-center justify-center">
                <svg className="absolute inset-0" viewBox="0 0 36 36" aria-hidden>
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="none"
                    stroke="rgb(var(--bg-subtle))"
                    strokeWidth="3"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="none"
                    stroke="rgb(var(--brand-500))"
                    strokeWidth="3"
                    strokeDasharray={`${(c.similarity / 100) * 94.2} 94.2`}
                    strokeDashoffset="0"
                    transform="rotate(-90 18 18)"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="text-[10px] font-semibold text-fg tabular">
                  {c.similarity}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-sm text-fg group-hover:text-brand-600 dark:group-hover:text-brand-500 transition-colors">
                    {c.caseNumber}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium border",
                      config.tone
                    )}
                  >
                    <Icon className="h-2.5 w-2.5" strokeWidth={2.5} />
                    {config.label}
                  </span>
                  {c.filed && (
                    <span className="text-[10px] font-medium text-risk-critical">
                      SAR filed
                    </span>
                  )}
                </div>
                <p className="text-xs text-fg-secondary mt-1 leading-snug">{c.summary}</p>
              </div>

              <ArrowUpRight className="h-4 w-4 text-fg-muted opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
