"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, FileCheck2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/states/skeleton";
import { ErrorState } from "@/components/states/error-state";
import { useCase, useTransitionCase } from "../hooks/use-cases";
import { allowedTransitions, CASE_STATE_LABELS } from "../lib/state-machine";
import { CasePriorityPill } from "./case-priority-pill";
import { CaseStateStrip } from "./case-state-strip";
import { CaseTimeline } from "./case-timeline";
import { useAuthStore } from "@/stores/auth.store";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function CaseDetail({ id }: { id: string }) {
  const { data: c, isLoading, isError, refetch } = useCase(id);
  const transition = useTransitionCase();
  const userRoles = useAuthStore((s) => s.session?.user.roles);

  if (isLoading) return <CaseDetailSkeleton />;
  if (isError || !c) return <ErrorState onRetry={() => refetch()} />;

  // In mock mode, allow all transitions so the demo works
  const transitions = userRoles
    ? allowedTransitions(c.state, userRoles)
    : allowedTransitions(c.state, ["mlro", "investigator", "admin"]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <Link
        href="/cases"
        className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to cases
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-h1 text-fg font-mono">{c.caseNumber}</h1>
            <CasePriorityPill priority={c.priority} />
            {c.sarFiled && (
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium bg-risk-critical-bg text-risk-critical border border-risk-critical/20">
                <FileCheck2 className="h-3 w-3" />
                SAR filed
              </span>
            )}
          </div>
          <p className="text-sm text-fg-secondary">
            Customer:{" "}
            <Link
              href={`/customers/${c.customerId}`}
              className="text-fg font-medium hover:text-brand-600 dark:hover:text-brand-500 transition-colors"
            >
              {c.customerName}
            </Link>{" "}
            · Opened {formatDate(c.openedAt, { withTime: true })}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {transitions.map((t) => (
            <Button
              key={t.to}
              variant={t.variant === "primary" ? "default" : "outline"}
              size="sm"
              onClick={() => transition.mutate({ caseId: c.id, to: t.to })}
              disabled={transition.isPending}
              className={cn(
                t.variant === "primary" && "bg-brand-500 hover:bg-brand-600 text-white"
              )}
            >
              {t.label}
            </Button>
          ))}
        </div>
      </div>

      {/* State strip */}
      <Card className="bg-surface border-border-subtle">
        <CardContent className="py-6">
          <CaseStateStrip state={c.state} />
        </CardContent>
      </Card>

      {/* Two-column */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {/* Linked alerts */}
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">Linked alerts ({c.alertIds.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {c.alertIds.map((alertId) => (
                <Link
                  key={alertId}
                  href={`/alerts/${alertId}`}
                  className="flex items-center justify-between p-2.5 rounded-md hover:bg-subtle transition-colors group"
                >
                  <span className="font-mono text-sm text-fg group-hover:text-brand-600 dark:group-hover:text-brand-500">
                    {alertId}
                  </span>
                  <span className="text-xs text-fg-muted">View →</span>
                </Link>
              ))}
            </CardContent>
          </Card>

          {/* Timeline */}
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <CaseTimeline caseId={c.id} />
            </CardContent>
          </Card>
        </div>

        {/* Right rail */}
        <div className="space-y-4">
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <Row label="Case ID" value={<span className="font-mono text-xs">{c.id}</span>} />
                <Row label="State" value={CASE_STATE_LABELS[c.state]} />
                <Row label="Priority" value={<span className="capitalize">{c.priority}</span>} />
                <Row
                  label="Assignee"
                  value={c.assignedTo?.name ?? <span className="text-fg-muted">Unassigned</span>}
                />
                <Row label="Opened" value={formatDate(c.openedAt)} />
                {c.closedAt && <Row label="Closed" value={formatDate(c.closedAt)} />}
                <Row label="SAR filed" value={c.sarFiled ? "Yes" : "No"} />
              </dl>
            </CardContent>
          </Card>

          {c.resolution && (
            <Card className="bg-surface border-border-subtle">
              <CardHeader>
                <CardTitle className="text-h3">Resolution</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-fg-secondary leading-relaxed">{c.resolution}</p>
              </CardContent>
            </Card>
          )}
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

function CaseDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-24 w-full" />
      <div className="grid grid-cols-3 gap-4">
        <Skeleton className="h-96 col-span-2" />
        <Skeleton className="h-96" />
      </div>
    </div>
  );
}
