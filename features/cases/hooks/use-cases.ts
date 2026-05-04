"use client";

import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { invalidateAfter } from "@/lib/query/invalidation";
import { casesService } from "../services/cases.service";
import { CASE_STATE_LABELS } from "../lib/state-machine";
import type { CaseFilters, TransitionCasePayload, CreateCasePayload } from "../types";

export const caseKeys = {
  all: ["cases"] as const,
  list: (filters: CaseFilters) => [...caseKeys.all, "list", filters] as const,
  detail: (id: string) => [...caseKeys.all, "detail", id] as const,
  timeline: (id: string) => [...caseKeys.all, "timeline", id] as const,
};

export function useCases(filters: CaseFilters) {
  return useQuery({
    queryKey: caseKeys.list(filters),
    queryFn: ({ signal }) => casesService.list(filters, signal),
    placeholderData: keepPreviousData,
  });
}

export function useCase(id: string | undefined) {
  return useQuery({
    queryKey: caseKeys.detail(id ?? ""),
    queryFn: ({ signal }) => casesService.byId(id!, signal),
    enabled: Boolean(id),
  });
}

export function useCaseTimeline(id: string | undefined) {
  return useQuery({
    queryKey: caseKeys.timeline(id ?? ""),
    queryFn: ({ signal }) => casesService.timeline(id!, signal),
    enabled: Boolean(id),
  });
}

export function useTransitionCase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: TransitionCasePayload) => casesService.transition(p),
    onSuccess: (c) => {
      toast.success(`Case moved to "${CASE_STATE_LABELS[c.state]}"`);
      invalidateAfter(qc, "case.transition");
    },
    onError: () => toast.error("Couldn't transition case"),
  });
}

export function useCreateCase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateCasePayload) => casesService.create(p),
    onSuccess: (c) => {
      toast.success(`Case ${c.caseNumber} created`);
      invalidateAfter(qc, "case.create");
    },
    onError: () => toast.error("Couldn't create case"),
  });
}
