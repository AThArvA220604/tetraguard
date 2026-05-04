"use client";

import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Clock, ExternalLink, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useResolveMatch } from "../hooks/use-sanctions";
import { SANCTIONS_LISTS_META } from "../services/sanctions.mock";
import { formatDate, formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MatchOutcome, SanctionsMatch } from "../types";

const OUTCOME_LABELS: Record<MatchOutcome, string> = {
  true_match: "Confirmed match",
  false_match: "False positive",
  pending_review: "Pending review",
  needs_more_info: "Needs more info",
};

const OUTCOME_TONES: Record<MatchOutcome, string> = {
  true_match: "bg-risk-critical-bg text-risk-critical border-risk-critical/30",
  false_match: "bg-risk-low-bg text-risk-low border-risk-low/20",
  pending_review: "bg-status-info/10 text-status-info border-status-info/20",
  needs_more_info: "bg-risk-medium-bg text-risk-medium border-risk-medium/20",
};

export function MatchCard({
  match, resultId, index = 0,
}: { match: SanctionsMatch; resultId: string; index?: number }) {
  const resolve = useResolveMatch();
  const listMeta = SANCTIONS_LISTS_META[match.list];

  const handleResolve = (outcome: MatchOutcome) => {
    resolve.mutate({ resultId, matchId: match.id, outcome });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.05 }}
      className="rounded-lg border border-border-subtle bg-surface p-4"
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0 flex-1">
          {/* Top meta */}
          <div className="flex items-center gap-2 flex-wrap mb-2 text-xs">
            <span
              className={cn(
                "inline-flex items-center rounded-md px-2 py-0.5 font-medium border",
                listMeta.tone
              )}
            >
              {listMeta.label}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-subtle text-fg-secondary">
              <span className="font-medium tabular text-fg">{match.matchScore}%</span>
              match
            </span>
            {match.outcome && (
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-1.5 py-0.5 text-[11px] font-medium border",
                  OUTCOME_TONES[match.outcome]
                )}
              >
                {OUTCOME_LABELS[match.outcome]}
              </span>
            )}
          </div>

          {/* Name */}
          <h4 className="text-sm font-semibold text-fg leading-tight">
            {match.matchedName}
          </h4>

          {/* Aliases */}
          {match.aliases.length > 0 && (
            <p className="text-xs text-fg-muted mt-0.5">
              <span className="text-fg-muted/80">aka</span>{" "}
              {match.aliases.join(" · ")}
            </p>
          )}

          {/* Details grid */}
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
            {match.birthDate && (
              <Field label="Birth date" value={formatDate(match.birthDate)} />
            )}
            {match.countries.length > 0 && (
              <Field label="Countries" value={match.countries.join(", ")} />
            )}
            {match.programs.length > 0 && (
              <Field
                label="Programs"
                value={
                  <div className="flex flex-wrap gap-1">
                    {match.programs.map((p) => (
                      <code
                        key={p}
                        className="font-mono text-[10px] px-1 py-0.5 rounded bg-subtle text-fg"
                      >
                        {p}
                      </code>
                    ))}
                  </div>
                }
              />
            )}
            {match.designatedAt && (
              <Field label="Designated" value={formatDate(match.designatedAt)} />
            )}
          </dl>

          {/* Source */}
          {match.sourceUrl && (
            <a
              href={match.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-3 text-xs text-brand-600 dark:text-brand-500 hover:underline"
            >
              View source list
              <ExternalLink className="h-3 w-3" />
            </a>
          )}

          {/* Resolution metadata */}
          {match.reviewedBy && match.reviewedAt && (
            <p className="mt-3 pt-3 border-t border-border-subtle text-xs text-fg-muted">
              Resolved by{" "}
              <span className="text-fg-secondary">{match.reviewedBy.name}</span>{" "}
              {formatRelativeTime(match.reviewedAt)}
              {match.notes && (
                <>
                  {" · "}
                  <span className="italic">"{match.notes}"</span>
                </>
              )}
            </p>
          )}
        </div>

        {/* Critical match warning rail */}
        {match.matchScore >= 85 && match.outcome !== "false_match" && (
          <div className="shrink-0">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-risk-critical-bg text-risk-critical border border-risk-critical/30 text-xs font-medium">
              <AlertTriangle className="h-3 w-3" />
              High-confidence
            </span>
          </div>
        )}
      </div>

      {/* Resolution actions */}
      {match.outcome === "pending_review" && (
        <div className="mt-4 pt-3 border-t border-border-subtle flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleResolve("true_match")}
            disabled={resolve.isPending}
            className="text-risk-critical hover:text-risk-critical hover:bg-risk-critical-bg"
          >
            <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
            Confirm match
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleResolve("false_match")}
            disabled={resolve.isPending}
            className="text-risk-low hover:text-risk-low hover:bg-risk-low-bg"
          >
            <XCircle className="h-3.5 w-3.5 mr-1.5" />
            Mark false positive
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => handleResolve("needs_more_info")}
            disabled={resolve.isPending}
          >
            <Clock className="h-3.5 w-3.5 mr-1.5" />
            Needs more info
          </Button>
        </div>
      )}
    </motion.div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <>
      <dt className="text-fg-muted">{label}</dt>
      <dd className="text-fg">{value}</dd>
    </>
  );
}
