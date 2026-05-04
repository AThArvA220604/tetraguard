export { KycQueueTable } from "./components/kyc-queue-table";
export { KycCustomerDetail } from "./components/kyc-customer-detail";
export { KycDocumentRow } from "./components/kyc-document-row";
export { KycStatusPill } from "./components/kyc-status-pill";
export { KycStatsRow } from "./components/kyc-stats-row";
export { RiskBandBadge } from "./components/risk-band-badge";

export {
  useKycCustomers,
  useKycCustomer,
  useKycStats,
  useApproveKyc,
  useRejectKyc,
  useRequestMoreDocs,
  useVerifyDocument,
  kycKeys,
} from "./hooks/use-kyc";

export type {
  KycCustomer,
  KycDocument,
  KycFilters as KycFiltersType,
  ApproveKycPayload,
  RejectKycPayload,
  RequestMoreDocsPayload,
  VerifyDocumentPayload,
  DocumentKind,
  DocumentStatus,
} from "./types";
