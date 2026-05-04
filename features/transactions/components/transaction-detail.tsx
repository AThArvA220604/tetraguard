"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Flag, Ban, ExternalLink, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/states/skeleton";
import { ErrorState } from "@/components/states/error-state";
import { useTransaction, useTransactionTimeline, useFlagTransaction, useBlockTransaction, useRescoreTransaction } from "../hooks/use-transactions";
import { TxStatusPill } from "./tx-status-pill";
import { RiskScoreBar } from "./risk-score-bar";
import { TransactionTimeline } from "./transaction-timeline";
import { RiskExplanationPanel } from "./risk-explanation-panel";
import { Can } from "@/components/auth/can";
import { seedQueries } from "@/lib/seed";
import { formatMoney, formatDate, maskId } from "@/lib/format";

export function TransactionDetail({ id }: { id: string }) {
  const { data: tx, isLoading, isError, refetch } = useTransaction(id);
  const flag = useFlagTransaction();
  const block = useBlockTransaction();
  const rescore = useRescoreTransaction();

  if (isLoading) return <TransactionDetailSkeleton />;
  if (isError || !tx) return <ErrorState onRetry={() => refetch()} />;

  const customerName = seedQueries.customerById(tx.customerId)?.legalName ?? tx.customerId;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Back link */}
      <Link
        href="/transactions"
        className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to transactions
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-h1 font-mono text-fg">{tx.id}</h1>
            <TxStatusPill status={tx.status} />
          </div>
          <p className="text-sm text-fg-secondary">
            {tx.type === "credit" ? "Credit from" : tx.type === "debit" ? "Debit to" : "Transfer with"}{" "}
            <span className="text-fg font-medium">{tx.counterpartyName ?? "Unknown"}</span> ·{" "}
            {formatDate(tx.occurredAt, { withTime: true })}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => rescore.mutate(tx.id)}
            disabled={rescore.isPending}
            title="Run rule engine + ML model and update the score"
          >
            <Sparkles className={`h-3.5 w-3.5 mr-1.5 text-brand-500 ${rescore.isPending ? "animate-pulse" : ""}`} />
            {rescore.isPending ? "Re-scoring…" : "Re-evaluate with ML"}
          </Button>
          <Can perm="transactions.flag">
            {tx.status === "cleared" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => flag.mutate({ transactionId: tx.id, reason: "Manual review" })}
                disabled={flag.isPending}
              >
                <Flag className="h-3.5 w-3.5 mr-1.5" />
                Flag
              </Button>
            )}
          </Can>
          <Can perm="transactions.block">
            {tx.status !== "blocked" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => block.mutate({ transactionId: tx.id, reason: "Blocked pending investigation" })}
                disabled={block.isPending}
                className="text-risk-critical hover:text-risk-critical hover:bg-risk-critical-bg"
              >
                <Ban className="h-3.5 w-3.5 mr-1.5" />
                Block
              </Button>
            )}
          </Can>
        </div>
      </div>

      {/* Hero amount */}
      <Card className="bg-surface border-border-subtle">
        <CardContent className="p-6">
          <p className="text-xs uppercase tracking-wide text-fg-muted font-medium mb-2">Amount</p>
          <div className="flex items-baseline gap-3">
            <span className="text-display-lg tabular text-fg leading-none">
              {formatMoney(tx.amount)}
            </span>
            {tx.amount.currency !== "USD" && (
              <span className="text-sm text-fg-muted">
                ≈ {formatMoney({ amount: tx.amountUsd, currency: "USD" })}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {/* Details */}
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-y-3 gap-x-6 text-sm">
                <DetailRow label="Customer" value={
                  <Link href={`/customers/${tx.customerId}`} className="text-fg hover:text-brand-600 dark:hover:text-brand-500 inline-flex items-center gap-1">
                    {customerName}
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                } />
                <DetailRow label="Customer ID" value={<span className="font-mono text-xs">{maskId(tx.customerId, 5)}</span>} />
                <DetailRow label="Counterparty" value={tx.counterpartyName ?? "—"} />
                <DetailRow label="Counterparty ID" value={<span className="font-mono text-xs">{maskId(tx.counterpartyId ?? "", 5)}</span>} />
                <DetailRow label="Channel" value={<span className="uppercase text-xs font-medium">{tx.channel}</span>} />
                <DetailRow label="Type" value={<span className="capitalize">{tx.type}</span>} />
                <DetailRow label="Origin" value={tx.originCountry ?? "—"} />
                <DetailRow label="Destination" value={tx.destinationCountry ?? "—"} />
              </dl>
            </CardContent>
          </Card>

          {/* Why was this flagged — drives off the rule engine output */}
          <RiskExplanationPanel txId={tx.id} />

          {/* Timeline */}
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <TransactionTimeline txId={tx.id} />
            </CardContent>
          </Card>
        </div>

        {/* Right rail */}
        <div className="space-y-4">
          {/* Risk score */}
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">Risk score</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-3">
                <span className="text-display tabular text-fg">{tx.riskScore}</span>
                <RiskScoreBar score={tx.riskScore} showLabel={false} className="scale-150 origin-right" />
              </div>
              {tx.flaggedReason && (
                <div className="mt-4 pt-4 border-t border-border-subtle">
                  <p className="text-xs uppercase tracking-wide text-fg-muted font-medium mb-2">
                    Flagged reason
                  </p>
                  <p className="text-sm text-fg">{tx.flaggedReason}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <>
      <dt className="text-fg-muted">{label}</dt>
      <dd className="text-fg text-right">{value}</dd>
    </>
  );
}

function TransactionDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-32" />
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
      </div>
      <Skeleton className="h-32 w-full" />
      <div className="grid grid-cols-3 gap-4">
        <Skeleton className="h-64 col-span-2" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}
