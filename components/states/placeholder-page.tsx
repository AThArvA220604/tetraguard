import type { LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Construction } from "lucide-react";

interface PlaceholderPageProps {
  title: string;
  subtitle: string;
  icon?: LucideIcon;
  step: string;
}

export function PlaceholderPage({ title, subtitle, icon = Construction, step }: PlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} subtitle={subtitle} />
      <div className="rounded-xl border border-border-subtle bg-surface">
        <EmptyState
          icon={icon}
          title="Coming up next"
          description={`This module is being built in ${step}. The data layer, types, and routing are already in place — only the UI is pending.`}
          size="lg"
        />
      </div>
    </div>
  );
}
