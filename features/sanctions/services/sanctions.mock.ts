import { seedRandom } from "@/lib/mock";
import type {
  SanctionsList,
  SanctionsMatch,
  ScreeningInput,
  ScreeningResult,
} from "../types";

const HISTORY_INPUTS: ScreeningInput[] = [
  { fullName: "Aurora Capital Partners", type: "business", countryCode: "GB" },
  { fullName: "Mohammed Hassan Al-Sayed", type: "individual", countryCode: "AE", dateOfBirth: "1968-03-12" },
  { fullName: "Brightline Holdings", type: "business", countryCode: "US" },
  { fullName: "Ivan Petrov", type: "individual", countryCode: "RU", dateOfBirth: "1971-11-04" },
  { fullName: "Patel Exports Ltd.", type: "business", countryCode: "IN" },
  { fullName: "Helios Energy Group", type: "business", countryCode: "AE" },
  { fullName: "Yuki Tanaka", type: "individual", countryCode: "JP", dateOfBirth: "1985-07-22" },
];

const POSSIBLE_MATCHES: Array<Omit<SanctionsMatch, "id" | "outcome" | "reviewedBy" | "reviewedAt" | "notes">> = [
  {
    list: "OFAC_SDN",
    matchedName: "Mohammed Hassan El-Sayed",
    matchScore: 89,
    aliases: ["M.H. Sayed", "Mohamed Sayed"],
    birthDate: "1968-03-12",
    countries: ["IR", "SY"],
    programs: ["IRAN", "SDGT"],
    designatedAt: "2019-02-14T00:00:00.000Z",
    sourceUrl: "https://sanctionssearch.ofac.treas.gov/",
  },
  {
    list: "UN_CONSOLIDATED",
    matchedName: "Mohamed H. Al-Sayed",
    matchScore: 72,
    aliases: ["Mohamed H Sayed"],
    birthDate: "1965-08-01",
    countries: ["LB"],
    programs: ["1267/1989/2253 ISIL (Da'esh) & Al-Qaida"],
    designatedAt: "2014-09-23T00:00:00.000Z",
  },
  {
    list: "OFAC_SDN",
    matchedName: "Petrov Ivan Sergeyevich",
    matchScore: 94,
    aliases: ["I.S. Petrov"],
    birthDate: "1971-11-04",
    countries: ["RU"],
    programs: ["UKRAINE-EO13662", "RUSSIA-EO14024"],
    designatedAt: "2022-04-06T00:00:00.000Z",
    sourceUrl: "https://sanctionssearch.ofac.treas.gov/",
  },
  {
    list: "PEP",
    matchedName: "Mohammed Al-Sayed (Cabinet Member, 2018-2022)",
    matchScore: 68,
    aliases: [],
    countries: ["AE"],
    programs: ["PEP_LEVEL_1"],
  },
  {
    list: "ADVERSE_MEDIA",
    matchedName: "Aurora Capital Partners (UK)",
    matchScore: 81,
    aliases: [],
    countries: ["GB"],
    programs: ["FINANCIAL_CRIME_REPORTING"],
  },
];

function buildMatchesForInput(input: ScreeningInput, rand: () => number): SanctionsMatch[] {
  const name = input.fullName.toLowerCase();
  const candidates: SanctionsMatch[] = [];

  // Synthesize matches based on input — name-similar entries get pulled
  POSSIBLE_MATCHES.forEach((m, idx) => {
    const matchedLower = m.matchedName.toLowerCase();
    const aliasMatch = m.aliases.some((a) => a.toLowerCase().includes(name) || name.includes(a.toLowerCase()));
    const nameOverlap = name.split(" ").some((token) => token.length > 2 && matchedLower.includes(token));

    if (aliasMatch || nameOverlap || (idx === 4 && input.fullName === "Aurora Capital Partners")) {
      candidates.push({
        ...m,
        id: `match_${idx}_${Math.floor(rand() * 1_000_000).toString(36)}`,
      });
    }
  });

  return candidates;
}

export function generateMockHistory(): ScreeningResult[] {
  const rand = seedRandom(101);
  const now = Date.now();

  return HISTORY_INPUTS.map((input, i) => {
    const ageMin = (i + 1) * 28 + Math.floor(rand() * 60);
    const matches = buildMatchesForInput(input, rand);
    return {
      id: `screen_${String(i + 1).padStart(5, "0")}`,
      input,
      status: "completed" as const,
      matches: matches.map((m, mi) => ({
        ...m,
        outcome: mi === 0 && matches.length === 1 ? "true_match" : matches.length > 1 ? "pending_review" : "false_match",
      })),
      screenedAt: new Date(now - ageMin * 60_000).toISOString(),
      screenedBy: { id: "u_investigator", name: "Priya Sharma" },
      durationMs: 380 + Math.floor(rand() * 600),
    };
  });
}

export const MOCK_SCREENINGS: ScreeningResult[] = generateMockHistory();

export function buildMatchesForLiveScreening(input: ScreeningInput): SanctionsMatch[] {
  const rand = seedRandom(input.fullName.length + 1);
  return buildMatchesForInput(input, rand).map((m) => ({ ...m, outcome: "pending_review" }));
}

export const SANCTIONS_LISTS_META: Record<SanctionsList, { label: string; tone: string }> = {
  OFAC_SDN: { label: "OFAC SDN", tone: "text-risk-critical bg-risk-critical-bg border-risk-critical/20" },
  UN_CONSOLIDATED: { label: "UN Consolidated", tone: "text-risk-critical bg-risk-critical-bg border-risk-critical/20" },
  EU_FSL: { label: "EU FSL", tone: "text-risk-high bg-risk-high-bg border-risk-high/20" },
  UK_HMT: { label: "UK HMT", tone: "text-risk-high bg-risk-high-bg border-risk-high/20" },
  PEP: { label: "PEP", tone: "text-risk-medium bg-risk-medium-bg border-risk-medium/20" },
  ADVERSE_MEDIA: { label: "Adverse Media", tone: "text-status-info bg-status-info/10 border-status-info/20" },
};
