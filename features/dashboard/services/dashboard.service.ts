import { api } from "@/lib/api/client";
import { isMock, mockDelay } from "@/lib/mock";
import type { AiInsightSummary, DashboardMetrics, RiskMatrix, VolumePoint, VolumeRange } from "../types";
import { buildMockMetrics, buildMockRiskMatrix, buildMockVolume, buildMockInsights } from "./dashboard.mock";

export const dashboardService = {
  async metrics(signal?: AbortSignal): Promise<DashboardMetrics> {
    if (isMock()) {
      await mockDelay(150, 350);
      return buildMockMetrics();
    }
    const { data } = await api.get<DashboardMetrics>("/dashboard/metrics", { signal });
    return data;
  },

  async riskMatrix(signal?: AbortSignal): Promise<RiskMatrix> {
    if (isMock()) {
      await mockDelay(200, 450);
      return buildMockRiskMatrix();
    }
    const { data } = await api.get<RiskMatrix>("/dashboard/risk-matrix", { signal });
    return data;
  },

  async volume(range: VolumeRange, signal?: AbortSignal): Promise<VolumePoint[]> {
    if (isMock()) {
      await mockDelay(150, 300);
      return buildMockVolume(range);
    }
    const { data } = await api.get<VolumePoint[]>("/dashboard/volume", { params: { range }, signal });
    return data;
  },

  async insights(signal?: AbortSignal): Promise<AiInsightSummary[]> {
    if (isMock()) {
      await mockDelay(200, 400);
      return buildMockInsights();
    }
    const { data } = await api.get<AiInsightSummary[]>("/dashboard/insights", { signal });
    return data;
  },
};
