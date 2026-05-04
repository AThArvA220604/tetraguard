import { api } from "@/lib/api/client";
import { isMock, mockDelay } from "@/lib/mock";
import { MOCK_INSIGHTS, buildMockExplanation } from "./sentinel.mock";
import type { PredictionExplanation, SentinelInsight } from "../types";

export const sentinelService = {
  async insights(signal?: AbortSignal): Promise<SentinelInsight[]> {
    if (isMock()) {
      await mockDelay(200, 450);
      return MOCK_INSIGHTS;
    }
    const { data } = await api.get<SentinelInsight[]>("/sentinel/insights", { signal });
    return data;
  },

  async insight(id: string, signal?: AbortSignal): Promise<SentinelInsight> {
    if (isMock()) {
      await mockDelay(120, 250);
      const i = MOCK_INSIGHTS.find((x) => x.id === id);
      if (!i) throw new Error("Insight not found");
      return i;
    }
    const { data } = await api.get<SentinelInsight>(`/sentinel/insights/${id}`, { signal });
    return data;
  },

  async explain(insightId: string, signal?: AbortSignal): Promise<PredictionExplanation> {
    if (isMock()) {
      await mockDelay(200, 400);
      const exp = buildMockExplanation(insightId);
      if (!exp) throw new Error("Explanation not available");
      return exp;
    }
    const { data } = await api.get<PredictionExplanation>(
      `/sentinel/insights/${insightId}/explain`,
      { signal }
    );
    return data;
  },
};
