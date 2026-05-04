"use client";

import { useQuery } from "@tanstack/react-query";
import { sentinelService } from "../services/sentinel.service";

export const sentinelKeys = {
  all: ["sentinel"] as const,
  insights: () => [...sentinelKeys.all, "insights"] as const,
  insight: (id: string) => [...sentinelKeys.all, "insight", id] as const,
  explain: (id: string) => [...sentinelKeys.all, "explain", id] as const,
};

export function useSentinelInsights() {
  return useQuery({
    queryKey: sentinelKeys.insights(),
    queryFn: ({ signal }) => sentinelService.insights(signal),
    staleTime: 30_000,
  });
}

export function useSentinelInsight(id: string | undefined) {
  return useQuery({
    queryKey: sentinelKeys.insight(id ?? ""),
    queryFn: ({ signal }) => sentinelService.insight(id!, signal),
    enabled: Boolean(id),
  });
}

export function useExplainPrediction(insightId: string | undefined) {
  return useQuery({
    queryKey: sentinelKeys.explain(insightId ?? ""),
    queryFn: ({ signal }) => sentinelService.explain(insightId!, signal),
    enabled: Boolean(insightId),
  });
}
