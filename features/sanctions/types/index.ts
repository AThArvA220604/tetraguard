import type { ISO8601, UUID } from "@/types";

export type SanctionsList =
  | "OFAC_SDN"        // US Treasury OFAC Specially Designated Nationals
  | "UN_CONSOLIDATED" // UN Security Council consolidated list
  | "EU_FSL"          // EU Financial Sanctions list
  | "UK_HMT"          // UK HM Treasury Office of Financial Sanctions Implementation
  | "PEP"             // Politically Exposed Persons
  | "ADVERSE_MEDIA";  // Adverse media screening

export type MatchOutcome =
  | "true_match"
  | "false_match"
  | "pending_review"
  | "needs_more_info";

export type ScreeningStatus = "screening" | "completed" | "failed";

export interface ScreeningInput {
  fullName: string;
  dateOfBirth?: string;
  countryCode?: string;
  type?: "individual" | "business";
  externalId?: string;
}

export interface SanctionsMatch {
  id: UUID;
  list: SanctionsList;
  matchedName: string;
  matchScore: number;            // 0-100 fuzzy match
  aliases: string[];
  birthDate?: string;
  countries: string[];
  programs: string[];            // e.g. ["IRAN", "SYRIA", "WMD"]
  designatedAt?: ISO8601;
  sourceUrl?: string;
  outcome?: MatchOutcome;
  reviewedBy?: { id: UUID; name: string };
  reviewedAt?: ISO8601;
  notes?: string;
}

export interface ScreeningResult {
  id: UUID;
  input: ScreeningInput;
  status: ScreeningStatus;
  matches: SanctionsMatch[];
  screenedAt: ISO8601;
  screenedBy: { id: UUID; name: string };
  durationMs: number;
}

export interface ResolveMatchPayload {
  resultId: UUID;
  matchId: UUID;
  outcome: MatchOutcome;
  notes?: string;
}
