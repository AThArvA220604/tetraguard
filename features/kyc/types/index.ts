import type {
  Customer,
  CustomerType,
  KycStatus,
  PageRequest,
  RiskBand,
  UUID,
  ISO8601,
} from "@/types";

export type { Customer, CustomerType, KycStatus };

export type DocumentKind =
  | "passport"
  | "national_id"
  | "drivers_license"
  | "proof_of_address"
  | "incorporation_cert"
  | "beneficial_ownership"
  | "tax_filing"
  | "bank_statement";

export type DocumentStatus = "pending" | "verified" | "rejected" | "expired";

export interface KycDocument {
  id: UUID;
  kind: DocumentKind;
  filename: string;
  status: DocumentStatus;
  uploadedAt: ISO8601;
  verifiedAt?: ISO8601;
  verifiedBy?: { id: UUID; name: string };
  expiresAt?: ISO8601;
  rejectionReason?: string;
  pageCount?: number;
}

export interface KycCustomer extends Customer {
  documents: KycDocument[];
  daysInQueue: number;
  openAlertCount: number;
  totalTransactions: number;
}

export interface KycFilters extends PageRequest {
  search?: string;
  kycStatus?: KycStatus[];
  riskBand?: RiskBand[];
  type?: CustomerType[];
  pepOnly?: boolean;
  sanctionedOnly?: boolean;
}

export interface ApproveKycPayload {
  customerId: UUID;
  notes?: string;
}

export interface RejectKycPayload {
  customerId: UUID;
  reason: string;
}

export interface RequestMoreDocsPayload {
  customerId: UUID;
  requestedDocs: DocumentKind[];
  message?: string;
}

export interface VerifyDocumentPayload {
  customerId: UUID;
  documentId: UUID;
}
