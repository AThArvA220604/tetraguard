import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import {
  ModelPerformanceCard,
  FeatureImportanceCard,
  ScoreDistributionCard,
  ConfusionMatrixCard,
  PerformanceTrendCard,
} from "@/features/risk-scoring";

export const metadata: Metadata = {
  title: "Risk scoring",
  description: "Model performance, feature importance, and score distribution.",
};

export default function RiskScoringPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Risk scoring"
        subtitle="Model performance, drift monitoring, and global feature importance for the SentinelX risk engine."
      />

      <ModelPerformanceCard />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <PerformanceTrendCard />
        </div>
        <ConfusionMatrixCard />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ScoreDistributionCard />
        <div className="lg:col-span-2">
          <FeatureImportanceCard />
        </div>
      </div>
    </div>
  );
}
