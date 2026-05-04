import { SEED, seedQueries } from "@/lib/seed";
import { seedRandom } from "@/lib/mock";
import type { DocumentKind, DocumentStatus, KycCustomer, KycDocument } from "../types";

/**
 * KYC mock — derives KycCustomer[] from SEED.customers, computing the
 * KYC-specific fields (documents, daysInQueue, openAlertCount, totalTransactions)
 * from the actual seeded data. This means the KYC queue numbers MATCH what
 * users see elsewhere — open the customer's profile and you see the same
 * alert count and transaction count.
 *
 * Documents are still synthesized (with deterministic pseudo-randomness) per
 * customer because we don't model real document storage.
 *
 * IMPORTANT: We use a Map for documents so they persist across re-derivations,
 * and rebuild the KycCustomer view on every read. That way, when SEED.customers
 * is mutated by an action handler (e.g. approveKyc), the view reflects it
 * immediately without a separate sync step.
 */

const DOC_KINDS_INDIVIDUAL: DocumentKind[] = ["passport", "proof_of_address"];
const DOC_KINDS_BUSINESS: DocumentKind[] = [
  "incorporation_cert",
  "beneficial_ownership",
  "tax_filing",
  "bank_statement",
];

function generateDocuments(customerId: string, type: "individual" | "business", kycStatus: KycCustomer["kycStatus"]): KycDocument[] {
  const seed = parseInt(customerId.replace(/\D/g, ""), 10) || 1;
  const rand = seedRandom(seed);
  const kinds = type === "individual" ? DOC_KINDS_INDIVIDUAL : DOC_KINDS_BUSINESS;
  const now = Date.now();

  return kinds.map((kind, idx) => {
    let status: DocumentStatus;
    if (kycStatus === "approved") status = "verified";
    else if (kycStatus === "rejected") status = idx === 0 ? "rejected" : "verified";
    else if (kycStatus === "expired") status = idx === 0 ? "expired" : "verified";
    else if (kycStatus === "in_review") status = idx <= Math.floor(rand() * kinds.length) ? "verified" : "pending";
    else status = "pending";

    const uploadedDays = Math.floor(rand() * 14) + 1;

    return {
      id: `doc_${customerId}_${idx}`,
      kind,
      filename: `${kind}_${Math.floor(rand() * 9999)}.pdf`,
      status,
      uploadedAt: new Date(now - uploadedDays * 86_400_000).toISOString(),
      verifiedAt: status === "verified"
        ? new Date(now - Math.floor(uploadedDays / 2) * 86_400_000).toISOString()
        : undefined,
      verifiedBy: status === "verified" ? { id: "u_investigator", name: "Priya Sharma" } : undefined,
      expiresAt: kind === "passport" || kind === "national_id"
        ? new Date(now + (status === "expired" ? -10 : 365 * 4) * 86_400_000).toISOString()
        : undefined,
      rejectionReason: status === "rejected"
        ? "Document image illegible — please re-upload at higher resolution."
        : undefined,
      pageCount: kind === "incorporation_cert" || kind === "tax_filing" ? 4 + Math.floor(rand() * 8) : 1 + Math.floor(rand() * 2),
    };
  });
}

// Documents are stored in a Map keyed by customerId. They persist across
// re-derivations of the KYC view, and individual-document mutations
// (verifyDocument) update them in place.
const documentsByCustomerId: Map<string, KycDocument[]> = new Map();

function getDocsFor(customerId: string, type: "individual" | "business", kycStatus: KycCustomer["kycStatus"]): KycDocument[] {
  let docs = documentsByCustomerId.get(customerId);
  if (!docs) {
    docs = generateDocuments(customerId, type, kycStatus);
    documentsByCustomerId.set(customerId, docs);
  }
  return docs;
}

/**
 * Build a fresh KycCustomer for a given customer id. Used by service
 * methods so they always return up-to-date state after mutations.
 */
export function buildKycView(customerId: string): KycCustomer | undefined {
  const customer = seedQueries.customerById(customerId);
  if (!customer) return undefined;

  const customerTransactions = seedQueries.transactionsByCustomerId(customer.id);
  const openAlerts = seedQueries.alertsByCustomerId(customer.id).filter(
    (a) => a.status === "open" || a.status === "investigating" || a.status === "escalated"
  );
  const daysInQueue = Math.floor(
    (Date.now() - new Date(customer.createdAt).getTime()) / 86_400_000
  );

  return {
    ...customer,
    documents: getDocsFor(customer.id, customer.type, customer.kycStatus),
    daysInQueue,
    openAlertCount: openAlerts.length,
    totalTransactions: customerTransactions.length,
  };
}

/**
 * The KYC mock array. Built lazily — every access re-derives from SEED.customers
 * so kyc status changes via action handlers are visible immediately.
 *
 * NOTE: This is a Proxy-like pattern — using a getter on a const won't work,
 * so we use a function that callers must invoke. The service code already
 * spreads MOCK_KYC into a new array for each list call, so we change those
 * sites to call this fresh-builder.
 */
export function getMockKyc(): KycCustomer[] {
  return SEED.customers
    .map((c) => buildKycView(c.id))
    .filter((v): v is KycCustomer => v !== undefined);
}

/**
 * Verify a single document — used by the per-document Verify button.
 * Mutates the documents map in place. Service writes audit separately.
 */
export function verifyDocumentInPlace(customerId: string, documentId: string): KycDocument[] {
  const docs = documentsByCustomerId.get(customerId);
  if (!docs) return [];
  const updated = docs.map((d) =>
    d.id === documentId
      ? {
          ...d,
          status: "verified" as DocumentStatus,
          verifiedAt: new Date().toISOString(),
          verifiedBy: { id: "u_admin", name: "You" },
        }
      : d
  );
  documentsByCustomerId.set(customerId, updated);
  return updated;
}

/**
 * Mark every document as verified — used when approving a customer.
 */
export function verifyAllDocs(customerId: string): void {
  const customer = seedQueries.customerById(customerId);
  if (!customer) return;
  const docs = getDocsFor(customerId, customer.type, customer.kycStatus);
  const verified = docs.map((d) => ({
    ...d,
    status: "verified" as DocumentStatus,
    verifiedAt: new Date().toISOString(),
    verifiedBy: { id: "u_admin", name: "You" },
  }));
  documentsByCustomerId.set(customerId, verified);
}

/** Backwards-compat export for any consumers that still use the old name. */
export const MOCK_KYC: KycCustomer[] = getMockKyc();
