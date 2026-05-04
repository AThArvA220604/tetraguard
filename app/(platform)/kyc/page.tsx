import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { KycQueueTable, KycStatsRow } from "@/features/kyc";

export const metadata: Metadata = {
  title: "KYC",
  description: "Customer onboarding, document verification, and ongoing due diligence.",
};

export default function KycPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="KYC"
        subtitle="Customer onboarding, document verification, and ongoing due diligence."
      />
      <KycStatsRow />
      <KycQueueTable />
    </div>
  );
}
