import { api } from "@/lib/api/client";
import { isMock, mockDelay } from "@/lib/mock";
import { buildMockRiskOverview } from "./risk-scoring.mock";
import type { RiskScoringOverview } from "../types";

export const riskScoringService = {
  async overview(signal?: AbortSignal): Promise<RiskScoringOverview> {
    if (isMock()) {
      await mockDelay(200, 400);
      return buildMockRiskOverview();
    }
    const { data } = await api.get<RiskScoringOverview>("/risk-scoring/overview", { signal });
    return data;
  },
};
