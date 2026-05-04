"use client";

import { useQuery } from "@tanstack/react-query";
import { dashboardService } from "../services/dashboard.service";
import type { VolumeRange } from "../types";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  metrics: () => [...dashboardKeys.all, "metrics"] as const,
  riskMatrix: () => [...dashboardKeys.all, "risk-matrix"] as const,
  volume: (range: VolumeRange) => [...dashboardKeys.all, "volume", range] as const,
  insights: () => [...dashboardKeys.all, "insights"] as const,
};

export function useDashboardMetrics() {
  return useQuery({
    queryKey: dashboardKeys.metrics(),
    queryFn: ({ signal }) => dashboardService.metrics(signal),
    staleTime: 30_000,
    refetchInterval: 60_000,    // refresh every minute — feels live without thrashing
  });
}

export function useRiskMatrix() {
  return useQuery({
    queryKey: dashboardKeys.riskMatrix(),
    queryFn: ({ signal }) => dashboardService.riskMatrix(signal),
    staleTime: 60_000,
  });
}

export function useTransactionVolume(range: VolumeRange) {
  return useQuery({
    queryKey: dashboardKeys.volume(range),
    queryFn: ({ signal }) => dashboardService.volume(range, signal),
    staleTime: 60_000,
  });
}

export function useDashboardInsights() {
  return useQuery({
    queryKey: dashboardKeys.insights(),
    queryFn: ({ signal }) => dashboardService.insights(signal),
    staleTime: 30_000,
  });
}
