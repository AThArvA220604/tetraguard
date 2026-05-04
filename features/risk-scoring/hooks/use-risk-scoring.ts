"use client";

import { useQuery } from "@tanstack/react-query";
import { riskScoringService } from "../services/risk-scoring.service";

export const riskScoringKeys = {
  overview: ["risk-scoring", "overview"] as const,
};

export function useRiskOverview() {
  return useQuery({
    queryKey: riskScoringKeys.overview,
    queryFn: ({ signal }) => riskScoringService.overview(signal),
    staleTime: 60_000,
  });
}
