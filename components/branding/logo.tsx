import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

export function Logo({ className, showWordmark = true, size = "md" }: LogoProps) {
  const dim = size === "sm" ? 24 : size === "lg" ? 36 : 28;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="rgb(var(--brand-500))" />
        {/* Stylized 'T' / shield mark */}
        <path
          d="M9 9.5h14M16 9.5v13m-5-3.5l5 3.5 5-3.5"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span
          className={cn(
            "font-semibold tracking-tight text-fg",
            size === "sm" && "text-sm",
            size === "md" && "text-base",
            size === "lg" && "text-lg"
          )}
        >
          Tetraguard
        </span>
      )}
    </div>
  );
}
