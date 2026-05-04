import type {
  PageRequest,
  Transaction,
  TxChannel,
  TxStatus,
  TxType,
  UUID,
} from "@/types";

export type { Transaction, TxChannel, TxStatus, TxType };

export interface TransactionFilters extends PageRequest {
  search?: string;
  status?: TxStatus[];
  channel?: TxChannel[];
  type?: TxType[];
  minAmountUsd?: number;
  maxAmountUsd?: number;
  customerId?: UUID;
  from?: string;
  to?: string;
  flaggedOnly?: boolean;
}

export interface FlagTransactionPayload {
  transactionId: UUID;
  reason: string;
}

export interface BlockTransactionPayload {
  transactionId: UUID;
  reason: string;
}

export interface TransactionTimelineEvent {
  id: UUID;
  ts: string;
  kind: "created" | "scored" | "flagged" | "alert_generated" | "reviewed" | "blocked" | "cleared";
  actor?: { id: UUID; name: string; type: "system" | "user" };
  detail: string;
}
