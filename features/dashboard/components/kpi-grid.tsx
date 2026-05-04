"use client";

import {
  AlertOctagon,
  Briefcase,
  UserCheck,
  ShieldAlert,
  Clock,
  Users,
} from "lucide-react";
import { useDashboardMetrics } from "../hooks/use-dashboard";
import { KpiCard } from "./kpi-card";
import { SkeletonCard } from "@/components/states/skeleton";
import { formatNumber } from "@/lib/format";

export function KpiGrid() {
  const { data, isLoading } = useDashboardMetrics();

  if (isLoading || !data) return <KpiGridSkeleton />;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
      <KpiCard
        index={0}
        label="Open alerts"
        value={formatNumber(data.openAlerts)}
        icon={AlertOctagon}
        tone={data.openAlerts > 200 ? "danger" : "default"}
        delta={{ value: data.openAlertsDelta, period: "yesterday" }}
        positiveIsGood={false}
        sparkline={data.openAlertsTrend}
      />
      <KpiCard
        index={1}
        label="Critical cases"
        value={data.criticalCases}
        icon={Briefcase}
        tone="danger"
        delta={{ value: data.criticalCasesDelta, period: "last week" }}
        positiveIsGood={false}
      />
      <KpiCard
        index={2}
        label="Pending KYC"
        value={data.pendingKyc}
        icon={UserCheck}
        tone="warning"
        delta={{ value: data.pendingKycDelta, period: "last week" }}
        positiveIsGood={false}
      />
      <KpiCard
        index={3}
        label="Sanctions hits (24h)"
        value={data.sanctionsHits24h}
        icon={ShieldAlert}
        delta={{ value: data.sanctionsHitsDelta, period: "yesterday" }}
        positiveIsGood={false}
      />
      <KpiCard
        index={4}
        label="Avg. resolution"
        value={`${data.avgResolutionHrs.toFixed(1)}h`}
        icon={Clock}
        delta={{ value: data.avgResolutionDelta, period: "last week" }}
        positiveIsGood={false}      // delta is negative=faster=GOOD; positiveIsGood=false flips correctly
      />
      <KpiCard
        index={5}
        label="Customers monitored"
        value={formatNumber(data.customersMonitored, { compact: true })}
        icon={Users}
      />
    </div>
  );
}

export function KpiGridSkeleton() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}
