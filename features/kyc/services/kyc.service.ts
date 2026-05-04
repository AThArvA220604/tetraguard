import { api } from "@/lib/api/client";
import { isMock, mockDelay } from "@/lib/mock";
import { SEVERITY_ORDER } from "@/lib/risk";
import { approveKyc as doApprove, rejectKyc as doReject } from "@/lib/seed/actions";
import type { Paginated } from "@/types";
import { MOCK_KYC, getMockKyc, buildKycView, verifyDocumentInPlace, verifyAllDocs } from "./kyc.mock";
import type {
  ApproveKycPayload,
  KycCustomer,
  KycFilters,
  RejectKycPayload,
  RequestMoreDocsPayload,
  VerifyDocumentPayload,
} from "../types";

export const kycService = {
  async list(filters: KycFilters = {}, signal?: AbortSignal): Promise<Paginated<KycCustomer>> {
    if (isMock()) {
      await mockDelay();
      return mockListKyc(filters);
    }
    const { data } = await api.get<Paginated<KycCustomer>>("/kyc", { params: filters, signal });
    return data;
  },

  async byId(id: string, signal?: AbortSignal): Promise<KycCustomer> {
    if (isMock()) {
      await mockDelay(150, 300);
      const c = buildKycView(id);
      if (!c) throw new Error("Customer not found");
      return c;
    }
    const { data } = await api.get<KycCustomer>(`/kyc/${id}`, { signal });
    return data;
  },

  async stats(signal?: AbortSignal) {
    if (isMock()) {
      await mockDelay(100, 200);
      const fresh = getMockKyc();
      return {
        pending: fresh.filter((c) => c.kycStatus === "pending").length,
        inReview: fresh.filter((c) => c.kycStatus === "in_review").length,
        approvedToday: 18,
        rejectedToday: 3,
      };
    }
    const { data } = await api.get("/kyc/stats", { signal });
    return data;
  },

  async approve({ customerId, notes }: ApproveKycPayload): Promise<KycCustomer> {
    if (isMock()) {
      await mockDelay(300, 600);
      // Cascading: writes audit + updates SEED.customers
      doApprove({ customerId, notes });
      // Mark all pending docs as verified — that's still a per-mock concern
      // since documents aren't in SEED
      verifyAllDocs(customerId);
      const view = buildKycView(customerId);
      if (!view) throw new Error("Customer not found");
      return view;
    }
    const { data } = await api.post<KycCustomer>(`/kyc/${customerId}/approve`, {});
    return data;
  },

  async reject({ customerId, reason }: RejectKycPayload): Promise<KycCustomer> {
    if (isMock()) {
      await mockDelay(300, 600);
      doReject({ customerId, reason });
      const view = buildKycView(customerId);
      if (!view) throw new Error("Customer not found");
      return view;
    }
    const { data } = await api.post<KycCustomer>(`/kyc/${customerId}/reject`, { reason });
    return data;
  },

  async requestMoreDocs(payload: RequestMoreDocsPayload): Promise<KycCustomer> {
    if (isMock()) {
      await mockDelay(300, 600);
      // Move to in_review without changing decision
      const view = buildKycView(payload.customerId);
      if (!view) throw new Error("Customer not found");
      return view;
    }
    const { data } = await api.post<KycCustomer>(`/kyc/${payload.customerId}/request-docs`, payload);
    return data;
  },

  async verifyDocument({ customerId, documentId }: VerifyDocumentPayload): Promise<KycCustomer> {
    if (isMock()) {
      await mockDelay(200, 450);
      verifyDocumentInPlace(customerId, documentId);
      const view = buildKycView(customerId);
      if (!view) throw new Error("Customer not found");
      return view;
    }
    const { data } = await api.post<KycCustomer>(
      `/kyc/${customerId}/documents/${documentId}/verify`,
      {}
    );
    return data;
  },
};

function mockListKyc(filters: KycFilters): Paginated<KycCustomer> {
  const {
    search, kycStatus, riskBand, type, pepOnly, sanctionedOnly,
    page = 1, pageSize = 25, sortBy = "daysInQueue", sortDir = "desc",
  } = filters;

  let items = getMockKyc();

  if (kycStatus?.length) items = items.filter((c) => kycStatus.includes(c.kycStatus));
  if (riskBand?.length) items = items.filter((c) => riskBand.includes(c.currentRiskBand));
  if (type?.length) items = items.filter((c) => type.includes(c.type));
  if (pepOnly) items = items.filter((c) => c.pepStatus);
  if (sanctionedOnly) items = items.filter((c) => c.sanctionsHit);
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (c) =>
        c.legalName.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.externalId.toLowerCase().includes(q)
    );
  }

  items.sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    if (sortBy === "currentRiskScore") return (a.currentRiskScore - b.currentRiskScore) * dir;
    if (sortBy === "currentRiskBand") return (SEVERITY_ORDER[a.currentRiskBand] - SEVERITY_ORDER[b.currentRiskBand]) * dir;
    if (sortBy === "daysInQueue") return (a.daysInQueue - b.daysInQueue) * dir;
    if (sortBy === "legalName") return a.legalName.localeCompare(b.legalName) * dir;
    return 0;
  });

  const total = items.length;
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    hasMore: start + pageSize < total,
  };
}
