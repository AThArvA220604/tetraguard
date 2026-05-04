import { cn } from "@/lib/utils";

/**
 * Unified status badge primitive.
 *
 * All status/severity pills in the platform render through this. The point
 * is that `tx-status-pill`, `alert-status-pill`, `severity-badge`,
 * `risk-band-badge`, etc. should look pixel-identical when next to each
 * other in a row — no drift in padding, font size, or border radius.
 *
 * This component takes the COMPUTED tones (Tailwind class strings) rather
 * than a status enum so each domain can map its enum to colors however it
 * wants. The styling here is enforced.
 *
 * Three variants:
 *   - "chip"  (default): rounded-full pill with bg + text colors. Most lists use this.
 *   - "solid": rounded-md, bold solid background. For the most-emphasized state (e.g. "blocked").
 *   - "dot":   text + a colored dot. For places where space is tight.
 */

interface StatusBadgeProps {
  label: string;
  /** Tailwind class string for the visual treatment. Use RISK_TOKENS or status-token maps. */
  toneClass: string;
  /** Colored leading dot, optional. */
  dotClass?: string;
  variant?: "chip" | "solid" | "dot";
  /** Right-aligned secondary value (e.g. score). Tabular numerals. */
  trailing?: string | number;
  /** Subtle pulse on the dot, used for "live"/"critical" indicators. */
  pulse?: boolean;
  className?: string;
}

export function StatusBadge({
  label,
  toneClass,
  dotClass,
  variant = "chip",
  trailing,
  pulse = false,
  className,
}: StatusBadgeProps) {
  // Locked-in: same h, px, font for every chip in the platform.
  const base = "inline-flex items-center gap-1.5 text-[11px] font-medium leading-tight";

  if (variant === "dot") {
    return (
      <span className={cn(base, "text-fg", className)}>
        {dotClass && (
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full shrink-0",
              dotClass,
              pulse && "animate-pulse"
            )}
          />
        )}
        <span>{label}</span>
        {trailing !== undefined && (
          <span className="tabular text-fg-muted">· {trailing}</span>
        )}
      </span>
    );
  }

  if (variant === "solid") {
    return (
      <span
        className={cn(
          base,
          "rounded-md px-2 py-0.5 text-fg-on-risk",
          toneClass,
          className
        )}
      >
        {label}
        {trailing !== undefined && (
          <span className="tabular opacity-80">· {trailing}</span>
        )}
      </span>
    );
  }

  // chip (default)
  return (
    <span className={cn(base, "rounded-full px-2 py-0.5 border", toneClass, className)}>
      {dotClass && (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full shrink-0",
            dotClass,
            pulse && "animate-pulse"
          )}
        />
      )}
      <span>{label}</span>
      {trailing !== undefined && (
        <span className="tabular opacity-80">· {trailing}</span>
      )}
    </span>
  );
}
