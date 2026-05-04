import { api } from "@/lib/api/client";
import { isMock, mockDelay } from "@/lib/mock";
import { MOCK_SCREENINGS, buildMatchesForLiveScreening } from "./sanctions.mock";
import type {
  ResolveMatchPayload,
  ScreeningInput,
  ScreeningResult,
} from "../types";

export const sanctionsService = {
  async screen(input: ScreeningInput, signal?: AbortSignal): Promise<ScreeningResult> {
    if (isMock()) {
      await mockDelay(700, 1300);   // simulate vendor lookup latency
      const result: ScreeningResult = {
        id: `screen_${Date.now().toString(36)}`,
        input,
        status: "completed",
        matches: buildMatchesForLiveScreening(input),
        screenedAt: new Date().toISOString(),
        screenedBy: { id: "u_investigator", name: "You" },
        durationMs: 700 + Math.floor(Math.random() * 600),
      };
      MOCK_SCREENINGS.unshift(result);
      return result;
    }
    const { data } = await api.post<ScreeningResult>("/sanctions/screen", input, { signal });
    return data;
  },

  async history(signal?: AbortSignal): Promise<ScreeningResult[]> {
    if (isMock()) {
      await mockDelay(150, 300);
      return MOCK_SCREENINGS;
    }
    const { data } = await api.get<ScreeningResult[]>("/sanctions/history", { signal });
    return data;
  },

  async resolveMatch({ resultId, matchId, outcome, notes }: ResolveMatchPayload): Promise<ScreeningResult> {
    if (isMock()) {
      await mockDelay(250, 500);
      const idx = MOCK_SCREENINGS.findIndex((s) => s.id === resultId);
      if (idx === -1) throw new Error("Result not found");
      MOCK_SCREENINGS[idx] = {
        ...MOCK_SCREENINGS[idx],
        matches: MOCK_SCREENINGS[idx].matches.map((m) =>
          m.id === matchId
            ? {
                ...m,
                outcome,
                notes,
                reviewedBy: { id: "u_investigator", name: "You" },
                reviewedAt: new Date().toISOString(),
              }
            : m
        ),
      };
      return MOCK_SCREENINGS[idx];
    }
    const { data } = await api.post<ScreeningResult>(
      `/sanctions/screenings/${resultId}/matches/${matchId}/resolve`,
      { outcome, notes }
    );
    return data;
  },
};
