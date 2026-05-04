/**
 * Core domain primitives shared across the platform.
 * Feature-specific types live inside features/<feature>/types.ts and import from here.
 */

export type ISO8601 = string;
export type UUID = string;
export type CurrencyCode = string; // ISO 4217 — "USD", "INR", etc.

export type RiskBand = "low" | "medium" | "high" | "critical";
export type Severity = RiskBand;

export interface Money {
  amount: number;            // Always store as number; format at the edge
  currency: CurrencyCode;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface PageRequest {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
}

export interface DateRange {
  from: ISO8601;
  to: ISO8601;
}

export type Result<T, E = ApiErrorShape> =
  | { ok: true; data: T }
  | { ok: false; error: E };

export interface ApiErrorShape {
  code: string;
  message: string;
  status: number;
  details?: Record<string, unknown>;
}
