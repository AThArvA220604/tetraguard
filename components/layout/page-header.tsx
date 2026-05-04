import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, subtitle, badge, actions, className }: PageHeaderProps) {
  return (
    <header className={cn("flex items-start justify-between gap-4 pb-6", className)}>
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2.5">
          <h1 className="text-h1 text-fg truncate">{title}</h1>
          {badge}
        </div>
        {subtitle && (
          <p className="text-body text-fg-secondary max-w-2xl">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </header>
  );
}
