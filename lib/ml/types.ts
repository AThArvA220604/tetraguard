/**
 * Wire contract with the Python ML service.
 *
 * IMPORTANT: These types must stay in sync with ml-service/app/models/schemas.py.
 * If you change one, change the other. Field names are snake_case to match the
 * Python service's convention — we don't transform on the wire.
 */

export type MlChannel = "wire" | "ach" | "card" | "crypto" | "internal";

export interface MlTransactionInput {
  transaction_id: string;
  customer_id: string;
  amount_usd: number;
  channel: MlChannel;
  occurred_at: string;        // ISO 8601
  origin_country?: string | null;
  destination_country?: string | null;
  counterparty_id?: string | null;
}

export interface MlCustomerContext {
  customer_id: string;
  account_age_days: number;
  total_transaction_count: number;
  is_pep: boolean;
  has_sanctions_hit: boolean;
  home_country: string;
}

export interface MlRecentActivity {
  velocity_1h: number;
  velocity_24h: number;
  customer_avg_amount: number;
  customer_amount_stddev: number;
  counterparty_seen_count: number;
}

export interface MlScoreRequest {
  transaction: MlTransactionInput;
  customer: MlCustomerContext;
  activity: MlRecentActivity;
}

export interface MlFeatureContribution {
  feature: string;
  value: number | string | boolean;
  contribution: number;
  description: string;
}

export interface MlScoreResponse {
  transaction_id: string;
  anomaly_score: number;
  is_anomaly: boolean;
  confidence: number;
  contributions: MlFeatureContribution[];
  model_version: string;
  scored_at: string;
}

/**
 * Stable feature names — matches FEATURE_NAMES in ml-service/app/scoring/features.py.
 * Used by the UI to render contribution bars with consistent ordering.
 */
export const ML_FEATURE_NAMES = [
  "amount_log",
  "amount_zscore_for_customer",
  "velocity_1h",
  "velocity_24h",
  "hour_of_day",
  "is_weekend",
  "channel_encoded",
  "is_cross_border",
  "dest_is_fatf_grey",
  "dest_is_sanctioned_adjacent",
  "customer_age_days_log",
  "customer_total_tx_count_log",
  "customer_pep",
  "customer_sanctions_hit",
  "counterparty_novelty",
] as const;

export type MlFeatureName = (typeof ML_FEATURE_NAMES)[number];
