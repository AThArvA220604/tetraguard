import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  size = "md",
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        size === "sm" && "py-8",
        size === "md" && "py-16",
        size === "lg" && "py-24",
        className
      )}
    >
      {Icon && (
        <div
          className={cn(
            "rounded-full bg-subtle ring-8 ring-subtle/40 mb-4 flex items-center justify-center text-fg-muted",
            size === "sm" && "h-10 w-10",
            size === "md" && "h-12 w-12",
            size === "lg" && "h-14 w-14"
          )}
        >
          <Icon className={cn(size === "sm" ? "h-5 w-5" : "h-6 w-6")} strokeWidth={1.75} />
        </div>
      )}
      <h3 className="text-fg font-medium">{title}</h3>
      {description && (
        <p className="text-sm text-fg-secondary mt-1 max-w-sm">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
