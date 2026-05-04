"use client";

import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { invalidateAfter } from "@/lib/query/invalidation";
import { transactionsService } from "../services/transactions.service";
import type {
  TransactionFilters,
  FlagTransactionPayload,
  BlockTransactionPayload,
} from "../types";

export const txKeys = {
  all: ["transactions"] as const,
  list: (filters: TransactionFilters) => [...txKeys.all, "list", filters] as const,
  detail: (id: string) => [...txKeys.all, "detail", id] as const,
  timeline: (id: string) => [...txKeys.all, "timeline", id] as const,
};

export function useTransactions(filters: TransactionFilters) {
  return useQuery({
    queryKey: txKeys.list(filters),
    queryFn: ({ signal }) => transactionsService.list(filters, signal),
    placeholderData: keepPreviousData,
  });
}

export function useTransaction(id: string | undefined) {
  return useQuery({
    queryKey: txKeys.detail(id ?? ""),
    queryFn: ({ signal }) => transactionsService.byId(id!, signal),
    enabled: Boolean(id),
  });
}

export function useTransactionTimeline(id: string | undefined) {
  return useQuery({
    queryKey: txKeys.timeline(id ?? ""),
    queryFn: ({ signal }) => transactionsService.timeline(id!, signal),
    enabled: Boolean(id),
  });
}

export function useFlagTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: FlagTransactionPayload) => transactionsService.flag(p),
    onSuccess: () => {
      toast.success("Transaction flagged. Alert routed to investigations queue.");
      invalidateAfter(qc, "transaction.flag");
    },
    onError: () => toast.error("Couldn't flag transaction"),
  });
}

export function useBlockTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: BlockTransactionPayload) => transactionsService.block(p),
    onSuccess: () => {
      toast.success("Transaction blocked. Critical alert raised for review.");
      invalidateAfter(qc, "transaction.block");
    },
    onError: () => toast.error("Couldn't block transaction"),
  });
}

/**
 * Trigger the full rule + ML rescoring pipeline. Calls the orchestrator via
 * /api/transactions/:id/rescore. The SSE stream pushes the result back when
 * the orchestrator finishes, but we also invalidate immediately on success
 * so the user sees the new score without waiting for the SSE round-trip.
 */
interface RescoreResponse {
  status: "scored" | "queued";
  transactionId: string;
  finalScore?: number;
  decision?: string;
  ruleScore?: number;
  mlScore?: number | null;
  modelVersion?: string | null;
  reasoning?: string;
  durationMs?: number;
  jobId?: string;
}

export function useRescoreTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (transactionId: string): Promise<RescoreResponse> => {
      const res = await fetch(`/api/transactions/${transactionId}/rescore`, { method: "POST" });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Rescore failed: ${res.status} ${body}`);
      }
      return res.json();
    },
    onSuccess: (data) => {
      if (data.status === "queued") {
        toast.info("Re-scoring in progress…", {
          description: "Result will appear when the worker completes.",
        });
      } else {
        const mlNote = data.mlScore != null
          ? `Rule: ${data.ruleScore} · ML: ${data.mlScore?.toFixed(0)} → ${data.finalScore}`
          : `Rule: ${data.ruleScore} (ML unavailable) → ${data.finalScore}`;
        toast.success(`Re-scored: ${data.decision}`, { description: mlNote });
      }
      invalidateAfter(qc, "transaction.flag");
    },
    onError: (err) => {
      toast.error("Re-score failed", {
        description: err instanceof Error ? err.message : undefined,
      });
    },
  });
}
