import { seedRandom } from "@/lib/mock";
import type { Customer, CustomerType, KycStatus, RiskBand } from "@/types";

/**
 * Customer seed.
 *
 * Why explicit names instead of more random generation: the demo story is
 * stronger when the same recognizable entities appear across transactions,
 * alerts, and cases. "Aurora Capital Partners" is more memorable than
 * "cus_00012" — and for a portfolio piece, memorability wins.
 *
 * The mix is deliberate:
 *   - 28 businesses, 12 individuals (matches typical AML investigation caseload)
 *   - 4 explicitly high-risk anchors that drive the rule-engine demo cases
 *   - PEP / sanctions hits distributed realistically (~5% PEP, ~2.5% sanctions)
 */

interface CustomerSeed {
  legalName: string;
  type: CustomerType;
  countryCode: string;
  // Risk profile drives how aggressively this customer's transactions are
  // generated to look suspicious. Anchors high → rule engine flags more.
  profile: "clean" | "normal" | "elevated" | "high_risk";
  pep?: boolean;
  sanctionsHit?: boolean;
  notes?: string;       // appears in AI insights as "context"
}

const SEED_CUSTOMERS: CustomerSeed[] = [
  // ---- High-risk anchors (these power the headline demo cases) ----
  { legalName: "Aurora Capital Partners",        type: "business",   countryCode: "GB", profile: "high_risk", notes: "Active structuring pattern across 14 wires" },
  { legalName: "Crescent Holdings BV",           type: "business",   countryCode: "NL", profile: "high_risk", notes: "Newly incorporated, shell ring suspect" },
  { legalName: "Sandstone Ventures Ltd",         type: "business",   countryCode: "RU", profile: "high_risk", sanctionsHit: true, notes: "OFAC SDN match (94% confidence)" },
  { legalName: "Mohammed Hassan Al-Sayed",       type: "individual", countryCode: "AE", profile: "high_risk", pep: true, notes: "PEP — former cabinet member, enhanced DD required" },

  // ---- Elevated risk (will trigger some rules, drives 'medium' cases) ----
  { legalName: "Tradewind Partners SA",          type: "business",   countryCode: "CY", profile: "elevated", notes: "Cyprus jurisdiction, opaque ownership" },
  { legalName: "Ironwood Group Ltd",             type: "business",   countryCode: "MU", profile: "elevated" },
  { legalName: "Silverline FZE",                 type: "business",   countryCode: "AE", profile: "elevated" },
  { legalName: "Apex Commodities",               type: "business",   countryCode: "PA", profile: "elevated" },
  { legalName: "Westwind Capital",               type: "business",   countryCode: "VG", profile: "elevated" },
  { legalName: "Phoenix Trading FZE",            type: "business",   countryCode: "AE", profile: "elevated" },
  { legalName: "Vantage Global Services",        type: "business",   countryCode: "HK", profile: "elevated" },
  { legalName: "Helios Energy Group",            type: "business",   countryCode: "AE", profile: "elevated" },
  { legalName: "Ivan Petrov",                    type: "individual", countryCode: "RU", profile: "elevated", pep: true, notes: "PEP; recent corridor changes" },

  // ---- Normal / clean (the bulk of the portfolio) ----
  { legalName: "Sigma Industries Pvt Ltd",       type: "business",   countryCode: "IN", profile: "normal" },
  { legalName: "Northwind Logistics",            type: "business",   countryCode: "US", profile: "normal" },
  { legalName: "Cobalt Resources Inc.",          type: "business",   countryCode: "CA", profile: "normal" },
  { legalName: "Patel Exports Ltd.",             type: "business",   countryCode: "IN", profile: "normal" },
  { legalName: "Brightline Holdings",            type: "business",   countryCode: "US", profile: "normal" },
  { legalName: "Meridian Trading Co.",           type: "business",   countryCode: "SG", profile: "normal" },
  { legalName: "Catalyst Ventures",              type: "business",   countryCode: "US", profile: "normal" },
  { legalName: "Nordic Maritime SA",             type: "business",   countryCode: "NO", profile: "normal" },
  { legalName: "BluePeak Solutions",             type: "business",   countryCode: "DE", profile: "normal" },
  { legalName: "Atlas Logistics",                type: "business",   countryCode: "DE", profile: "normal" },
  { legalName: "Peregrine Industries",           type: "business",   countryCode: "AU", profile: "clean" },
  { legalName: "Emerald Bay Trading",            type: "business",   countryCode: "IE", profile: "clean" },
  { legalName: "Rohan Mehta",                    type: "individual", countryCode: "IN", profile: "normal" },
  { legalName: "Aisha Patel",                    type: "individual", countryCode: "GB", profile: "normal" },
  { legalName: "Mateo Silva",                    type: "individual", countryCode: "BR", profile: "normal" },
  { legalName: "Yuki Tanaka",                    type: "individual", countryCode: "JP", profile: "clean" },
  { legalName: "Linnea Bergström",               type: "individual", countryCode: "SE", profile: "clean" },
  { legalName: "Elena Petrova",                  type: "individual", countryCode: "CY", profile: "elevated", notes: "Round-trip pattern with related party" },
  { legalName: "Daniel Park",                    type: "individual", countryCode: "KR", profile: "clean" },
  { legalName: "Fatima Diallo",                  type: "individual", countryCode: "SN", profile: "normal" },
  { legalName: "Lucas Miller",                   type: "individual", countryCode: "US", profile: "clean" },
  { legalName: "Omar Al-Mansoori",               type: "individual", countryCode: "AE", profile: "normal" },
  { legalName: "Helsinki Holdings Oy",           type: "business",   countryCode: "FI", profile: "clean" },
  { legalName: "Zenith Pharmaceuticals",         type: "business",   countryCode: "CH", profile: "normal" },
  { legalName: "Kobalt Steel GmbH",              type: "business",   countryCode: "DE", profile: "normal" },
  { legalName: "Sahara Trading LLC",             type: "business",   countryCode: "AE", profile: "elevated" },
  { legalName: "Pacific Rim Imports",            type: "business",   countryCode: "SG", profile: "normal" },
];

const KYC_STATUS_BY_PROFILE: Record<CustomerSeed["profile"], () => KycStatus> = {
  clean:      () => "approved",
  normal:     () => "approved",
  elevated:   () => "in_review",
  high_risk:  () => "in_review",
};

const RISK_SCORE_BY_PROFILE: Record<CustomerSeed["profile"], [number, number]> = {
  clean:     [3, 18],
  normal:    [12, 35],
  elevated:  [40, 65],
  high_risk: [68, 88],
};

function bandFromScore(score: number): RiskBand {
  if (score >= 75) return "critical";
  if (score >= 50) return "high";
  if (score >= 25) return "medium";
  return "low";
}

export interface SeededCustomer extends Customer {
  // Internal: drives transaction generation patterns. Not exposed in UI types.
  _profile: CustomerSeed["profile"];
  _notes?: string;
}

/**
 * Generate the canonical 40-customer dataset. Deterministic — same output
 * across runs because seedRandom uses a fixed seed.
 */
export function buildCustomers(): SeededCustomer[] {
  const rand = seedRandom(2026_04_26);
  const now = Date.now();

  return SEED_CUSTOMERS.map((seed, i) => {
    const [scoreMin, scoreMax] = RISK_SCORE_BY_PROFILE[seed.profile];
    const score = Math.floor(scoreMin + rand() * (scoreMax - scoreMin));
    const ageDays = 30 + Math.floor(rand() * 720);
    const id = `cus_${String(10_001 + i).padStart(5, "0")}`;

    const dateOfBirth = seed.type === "individual"
      ? `19${50 + Math.floor(rand() * 50)}-${String(1 + Math.floor(rand() * 12)).padStart(2, "0")}-${String(1 + Math.floor(rand() * 28)).padStart(2, "0")}`
      : undefined;

    const incorporationDate = seed.type === "business"
      // High-risk businesses are deliberately recently incorporated (a red flag)
      ? new Date(now - (seed.profile === "high_risk" ? 30 + rand() * 60 : 365 + rand() * 3650) * 86_400_000).toISOString()
      : undefined;

    return {
      id,
      externalId: `EXT-${String(100_000 + i * 7).padStart(7, "0")}`,
      type: seed.type,
      legalName: seed.legalName,
      countryCode: seed.countryCode,
      dateOfBirth,
      incorporationDate,
      kycStatus: KYC_STATUS_BY_PROFILE[seed.profile](),
      pepStatus: Boolean(seed.pep),
      sanctionsHit: Boolean(seed.sanctionsHit),
      currentRiskScore: score,
      currentRiskBand: bandFromScore(score),
      createdAt: new Date(now - ageDays * 86_400_000).toISOString(),
      updatedAt: new Date(now - Math.floor(rand() * ageDays) * 86_400_000).toISOString(),
      _profile: seed.profile,
      _notes: seed.notes,
    };
  });
}
