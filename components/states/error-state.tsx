import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load this data. Please try again.",
  onRetry,
  className,
  size = "md",
}: ErrorStateProps) {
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
      <div className="h-12 w-12 rounded-full bg-risk-critical-bg ring-8 ring-risk-critical/5 mb-4 flex items-center justify-center text-risk-critical">
        <AlertTriangle className="h-6 w-6" strokeWidth={1.75} />
      </div>
      <h3 className="text-fg font-medium">{title}</h3>
      <p className="text-sm text-fg-secondary mt-1 max-w-sm">{description}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm" className="mt-5">
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
          Retry
        </Button>
      )}
    </div>
  );
}
