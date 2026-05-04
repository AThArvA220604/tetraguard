"use client";

import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { invalidateAfter } from "@/lib/query/invalidation";
import { kycService } from "../services/kyc.service";
import type {
  ApproveKycPayload,
  KycFilters,
  RejectKycPayload,
  RequestMoreDocsPayload,
  VerifyDocumentPayload,
} from "../types";

export const kycKeys = {
  all: ["kyc"] as const,
  list: (f: KycFilters) => [...kycKeys.all, "list", f] as const,
  detail: (id: string) => [...kycKeys.all, "detail", id] as const,
  stats: () => [...kycKeys.all, "stats"] as const,
};

export function useKycCustomers(filters: KycFilters) {
  return useQuery({
    queryKey: kycKeys.list(filters),
    queryFn: ({ signal }) => kycService.list(filters, signal),
    placeholderData: keepPreviousData,
  });
}

export function useKycCustomer(id: string | undefined) {
  return useQuery({
    queryKey: kycKeys.detail(id ?? ""),
    queryFn: ({ signal }) => kycService.byId(id!, signal),
    enabled: Boolean(id),
  });
}

export function useKycStats() {
  return useQuery({
    queryKey: kycKeys.stats(),
    queryFn: ({ signal }) => kycService.stats(signal),
    staleTime: 30_000,
  });
}

export function useApproveKyc() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: ApproveKycPayload) => kycService.approve(p),
    onSuccess: () => {
      toast.success("Customer approved");
      invalidateAfter(qc, "kyc.approve");
    },
    onError: () => toast.error("Couldn't approve customer"),
  });
}

export function useRejectKyc() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: RejectKycPayload) => kycService.reject(p),
    onSuccess: () => {
      toast.success("Customer rejected");
      invalidateAfter(qc, "kyc.reject");
    },
    onError: () => toast.error("Couldn't reject customer"),
  });
}

export function useRequestMoreDocs() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: RequestMoreDocsPayload) => kycService.requestMoreDocs(p),
    onSuccess: () => {
      toast.success("Document request sent");
      invalidateAfter(qc, "kyc.requestMoreDocs");
    },
    onError: () => toast.error("Couldn't send request"),
  });
}

export function useVerifyDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: VerifyDocumentPayload) => kycService.verifyDocument(p),
    onSuccess: () => {
      toast.success("Document verified");
      invalidateAfter(qc, "kyc.verifyDocument");
    },
    onError: () => toast.error("Couldn't verify document"),
  });
}
