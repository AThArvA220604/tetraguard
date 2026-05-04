import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { CasesTable } from "@/features/cases";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Can } from "@/components/auth/can";

export const metadata: Metadata = {
  title: "Cases",
  description: "Investigation workspace for AML cases.",
};

export default function CasesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Cases"
        subtitle="Manage investigations from intake through SAR filing and closure."
        actions={
          <Can perm="cases.create">
            <Button size="sm" className="bg-brand-500 hover:bg-brand-600 text-white">
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              New case
            </Button>
          </Can>
        }
      />
      <CasesTable />
    </div>
  );
}
