import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import {
  AlertsTable,
  AlertFilters,
  AlertsBulkBar,
} from "@/features/alerts";

export const metadata: Metadata = {
  title: "Alerts",
  description: "Investigate and triage AML alerts in real time.",
};

export default function AlertsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Alerts"
        subtitle="Triage, assign, and resolve AML alerts as they fire from the rule engine and SentinelX."
      />

      <AlertFilters />
      <AlertsTable />
      <AlertsBulkBar />
    </div>
  );
}
