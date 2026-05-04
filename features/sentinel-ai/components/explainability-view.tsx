"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Sparkles, Cpu, Calendar, MessageSquarePlus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/states/skeleton";
import { ErrorState } from "@/components/states/error-state";
import { useExplainPrediction, useSentinelInsight } from "../hooks/use-sentinel";
import { FeatureContributionsChart } from "./feature-contributions-chart";
import { CounterfactualsList } from "./counterfactuals-list";
import { SimilarCasesList } from "./similar-cases-list";
import { SeverityBadge } from "@/features/alerts";
import { bandFromScore, RISK_TOKENS } from "@/lib/risk";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ExplainabilityView({ insightId }: { insightId: string }) {
  const insightQ = useSentinelInsight(insightId);
  const explainQ = useExplainPrediction(insightId);

  if (insightQ.isLoading || explainQ.isLoading) return <ExplainSkeleton />;
  if (insightQ.isError || explainQ.isError || !insightQ.data || !explainQ.data) {
    return <ErrorState onRetry={() => { insightQ.refetch(); explainQ.refetch(); }} />;
  }

  const insight = insightQ.data;
  const explanation = explainQ.data;
  const band = bandFromScore(explanation.predictionScore);
  const tokens = RISK_TOKENS[band];

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <Link
        href="/sentinel"
        className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to insights
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-500 font-medium">
              <Sparkles className="h-3 w-3" />
              SentinelX explanation
            </span>
            <span className="text-fg-muted">·</span>
            <SeverityBadge severity={insight.severity} variant="dot" />
            <span className="text-fg-muted">·</span>
            <span className="text-fg-muted">{insight.typology}</span>
          </div>
          <h1 className="text-h1 text-fg leading-tight">{insight.headline}</h1>
        </div>

        <Button size="sm" className="bg-brand-500 hover:bg-brand-600 text-white shrink-0">
          <MessageSquarePlus className="h-3.5 w-3.5 mr-1.5" />
          Ask SentinelX
        </Button>
      </div>

      {/* Score hero */}
      <Card className="bg-surface border-border-subtle">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wide text-fg-muted font-medium">
                Prediction
              </p>
              <div className="flex items-baseline gap-2">
                <span className={cn("text-display-lg tabular leading-none", tokens.text)}>
                  {explanation.predictionScore}
                </span>
                <span className="text-sm text-fg-muted">/ 100</span>
              </div>
              <p className="text-xs text-fg-secondary capitalize">{band} risk band</p>
            </div>

            <div className="space-y-1 md:border-l md:border-border-subtle md:pl-6">
              <p className="text-xs uppercase tracking-wide text-fg-muted font-medium">
                Population baseline
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-display tabular text-fg-secondary leading-none">
                  {explanation.baselineScore}
                </span>
                <span className="text-sm text-fg-muted">/ 100</span>
              </div>
              <p className="text-xs text-fg-secondary">
                Average across {insight.affectedEntityCount > 1 ? "similar entities" : "your portfolio"}
              </p>
            </div>

            <div className="space-y-1 md:border-l md:border-border-subtle md:pl-6">
              <p className="text-xs uppercase tracking-wide text-fg-muted font-medium">
                Lift over baseline
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-display tabular text-risk-high leading-none">
                  +{explanation.predictionScore - explanation.baselineScore}
                </span>
              </div>
              <p className="text-xs text-fg-secondary">
                {((explanation.predictionScore / Math.max(1, explanation.baselineScore)) * 100 - 100).toFixed(0)}% above baseline
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Two-column */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {/* Contributions */}
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">Why this score?</CardTitle>
              <CardDescription>
                Each feature's contribution to the prediction. Bars to the right pushed the score{" "}
                <span className="text-risk-high font-medium">up</span>; bars to the left pulled it{" "}
                <span className="text-risk-low font-medium">down</span>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FeatureContributionsChart contributions={explanation.contributions} />
            </CardContent>
          </Card>

          {/* Counterfactuals */}
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">What would change the verdict?</CardTitle>
              <CardDescription>
                Counterfactual scenarios — minimal changes that would shift the score most.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CounterfactualsList
                counterfactuals={explanation.counterfactuals}
                currentScore={explanation.predictionScore}
              />
            </CardContent>
          </Card>

          {/* Similar cases */}
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">Similar past cases</CardTitle>
              <CardDescription>
                Cases your team has resolved with similar feature signatures.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SimilarCasesList cases={explanation.similarCases} />
            </CardContent>
          </Card>
        </div>

        {/* Right rail — Model card */}
        <div className="space-y-4">
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3 flex items-center gap-2">
                <Cpu className="h-4 w-4 text-fg-muted" />
                Model card
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <Row label="Model" value={explanation.modelName} />
                <Row label="Version" value={<span className="font-mono text-xs">{explanation.modelVersion}</span>} />
                <Row label="Trained" value={
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-fg-muted" />
                    {formatDate(explanation.trainedAt)}
                  </span>
                } />
                <Row label="Confidence" value={<span className="tabular">{insight.confidence}%</span>} />
              </dl>
            </CardContent>
          </Card>

          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">Linked items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {insight.relatedAlertIds.map((alertId) => (
                <Link
                  key={alertId}
                  href={`/alerts/${alertId}`}
                  className="flex items-center justify-between p-2 rounded-md hover:bg-subtle transition-colors text-xs"
                >
                  <span className="font-mono text-fg-secondary">{alertId}</span>
                  <span className="text-brand-600 dark:text-brand-500">View →</span>
                </Link>
              ))}
              {insight.relatedCaseIds.map((caseId) => (
                <Link
                  key={caseId}
                  href={`/cases/${caseId}`}
                  className="flex items-center justify-between p-2 rounded-md hover:bg-subtle transition-colors text-xs"
                >
                  <span className="font-mono text-fg-secondary">{caseId}</span>
                  <span className="text-brand-600 dark:text-brand-500">View →</span>
                </Link>
              ))}
            </CardContent>
          </Card>

          {/* Compliance disclaimer */}
          <div className="rounded-lg bg-subtle border border-border-subtle p-3">
            <p className="text-xs text-fg-secondary leading-relaxed">
              <span className="font-medium text-fg">Regulatory note.</span> SentinelX provides
              decision support, not decisions. Final compliance determinations require human review.
              This explanation is logged in the audit trail.
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="text-fg text-right">{value}</dd>
    </div>
  );
}

function ExplainSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-12 w-full max-w-3xl" />
      <Skeleton className="h-32 w-full" />
      <div className="grid grid-cols-3 gap-4">
        <Skeleton className="h-96 col-span-2" />
        <Skeleton className="h-96" />
      </div>
    </div>
  );
}
