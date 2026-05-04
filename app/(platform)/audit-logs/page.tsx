import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { AuditLogTable } from "@/features/audit-logs";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { Can } from "@/components/auth/can";

export const metadata: Metadata = {
  title: "Audit logs",
  description: "Immutable, append-only log of every state-changing action.",
};

export default function AuditLogsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit logs"
        subtitle="Append-only record of every action across the platform — built for SOC 2 and regulatory review."
        actions={
          <Can perm="audit.export">
            <Button variant="outline" size="sm">
              <Download className="h-3.5 w-3.5 mr-1.5" />
              Export
            </Button>
          </Can>
        }
      />
      <AuditLogTable />
    </div>
  );
}
