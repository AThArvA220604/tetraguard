"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { sanctionsService } from "../services/sanctions.service";
import type { ResolveMatchPayload, ScreeningInput } from "../types";

export const sanctionsKeys = {
  all: ["sanctions"] as const,
  history: () => [...sanctionsKeys.all, "history"] as const,
};

export function useScreeningHistory() {
  return useQuery({
    queryKey: sanctionsKeys.history(),
    queryFn: ({ signal }) => sanctionsService.history(signal),
    staleTime: 30_000,
  });
}

export function useScreenSanctions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ScreeningInput) => sanctionsService.screen(input),
    onSuccess: (result) => {
      const matchCount = result.matches.length;
      if (matchCount === 0) {
        toast.success("No sanctions matches found");
      } else {
        toast.warning(`${matchCount} potential ${matchCount === 1 ? "match" : "matches"} — review required`);
      }
      qc.invalidateQueries({ queryKey: sanctionsKeys.history() });
    },
    onError: () => toast.error("Couldn't run screening"),
  });
}

export function useResolveMatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: ResolveMatchPayload) => sanctionsService.resolveMatch(p),
    onSuccess: () => {
      toast.success("Match resolved");
      qc.invalidateQueries({ queryKey: sanctionsKeys.history() });
    },
    onError: () => toast.error("Couldn't resolve match"),
  });
}
