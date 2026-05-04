import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { LiveStatusPill } from "@/components/states/live-status-pill";
import {
  KpiGrid,
  RiskHeatmap,
  TransactionVolumeChart,
  AiInsightsPanel,
  CriticalAlertsFeed,
} from "@/features/dashboard";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Real-time AML posture across all monitored entities.",
};

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Compliance operations"
        subtitle="Real-time AML posture across all monitored entities."
        badge={<LiveStatusPill />}
      />

      <KpiGrid />

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 xl:col-span-8 space-y-4">
          <TransactionVolumeChart />
          <RiskHeatmap />
        </div>
        <div className="col-span-12 xl:col-span-4 space-y-4">
          <AiInsightsPanel />
          <CriticalAlertsFeed />
        </div>
      </div>
    </div>
  );
}
