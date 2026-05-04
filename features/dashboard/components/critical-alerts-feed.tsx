"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, AlertOctagon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/states/skeleton";
import { EmptyState } from "@/components/states/empty-state";
import { useAlerts, SeverityBadge, AlertStatusPill } from "@/features/alerts";
import { formatRelativeTime } from "@/lib/format";

export function CriticalAlertsFeed() {
  const { data, isLoading } = useAlerts({
    status: ["open", "investigating", "escalated"],
    severity: ["critical", "high"],
    pageSize: 5,
    sortBy: "severity",
    sortDir: "asc",      // critical first
  });

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="text-h3">Live alerts queue</CardTitle>
          <CardDescription>Highest priority — needs eyes</CardDescription>
        </div>
        <Link
          href="/alerts"
          className="text-xs font-medium text-brand-600 dark:text-brand-500 hover:underline shrink-0"
        >
          View all
        </Link>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {isLoading ? (
          <>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </>
        ) : data?.items.length === 0 ? (
          <EmptyState
            icon={AlertOctagon}
            title="All clear"
            description="No critical or high-severity alerts in the open queue."
            size="sm"
          />
        ) : (
          data?.items.map((alert, i) => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.22, delay: i * 0.04 }}
            >
              <Link
                href={`/alerts/${alert.id}`}
                className="group flex items-center gap-3 p-2.5 rounded-md hover:bg-subtle transition-colors"
              >
                <SeverityBadge
                  severity={alert.severity}
                  variant="dot"
                  pulse={alert.severity === "critical" && alert.status === "open"}
                />

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-fg truncate">
                    {alert.customerName}
                  </p>
                  <p className="text-xs text-fg-muted truncate">{alert.ruleName}</p>
                </div>

                <AlertStatusPill status={alert.status} />

                <div className="text-xs text-fg-muted tabular shrink-0 w-12 text-right">
                  {formatRelativeTime(alert.createdAt)}
                </div>

                <ArrowRight className="h-3.5 w-3.5 text-fg-muted opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
              </Link>
            </motion.div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
