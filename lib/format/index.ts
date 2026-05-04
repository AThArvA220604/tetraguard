import type { Money } from "@/types";

/* ----------------------------- Currency ----------------------------- */

export function formatMoney(money: Money, opts?: { compact?: boolean; locale?: string }) {
  const { compact = false, locale = "en-US" } = opts ?? {};
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: money.currency,
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 2,
  }).format(money.amount);
}

export function formatNumber(value: number, opts?: { compact?: boolean; locale?: string }) {
  const { compact = false, locale = "en-US" } = opts ?? {};
  return new Intl.NumberFormat(locale, {
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0,
  }).format(value);
}

export function formatPercent(value: number, opts?: { decimals?: number; locale?: string }) {
  const { decimals = 1, locale = "en-US" } = opts ?? {};
  return new Intl.NumberFormat(locale, {
    style: "percent",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value / 100);
}

/* ------------------------------- Date ------------------------------- */

export function formatDate(iso: string, opts?: { withTime?: boolean }) {
  const date = new Date(iso);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(opts?.withTime && { hour: "2-digit", minute: "2-digit" }),
  });
}

export function formatRelativeTime(iso: string): string {
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diffSec = Math.round((now - then) / 1000);
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.round(diffSec / 60)}m ago`;
  if (diffSec < 86_400) return `${Math.round(diffSec / 3600)}h ago`;
  if (diffSec < 604_800) return `${Math.round(diffSec / 86_400)}d ago`;
  return formatDate(iso);
}

/* ----------------------------- Identifier --------------------------- */

/** Mask sensitive identifiers — used in audit logs, exports */
export function maskId(id: string, visible = 4): string {
  if (id.length <= visible * 2) return id;
  return `${id.slice(0, visible)}…${id.slice(-visible)}`;
}
