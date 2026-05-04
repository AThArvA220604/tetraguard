import { seedRandom } from "@/lib/mock";
import type { Transaction, TxChannel, TxType } from "@/types";
import type { SeededCustomer } from "./customers.seed";

/**
 * Transaction seed.
 *
 * Each customer's profile shapes their transaction history:
 *   - clean:      ~30-50 txs, all small ($100-$5K), no patterns
 *   - normal:     ~50-90 txs, varied amounts, occasional larger ones
 *   - elevated:   ~60-100 txs, includes some patterns (round trips, late-night)
 *   - high_risk:  ~80-130 txs, includes deliberate red flags:
 *                   * structuring (8-15 txs in $9K-10K range close together)
 *                   * round-trip (funds returning via 3rd party)
 *                   * sanctions corridor (txs to/from sanctioned jurisdictions)
 *
 * The point: when the rule engine runs, it should naturally surface the
 * high-risk customers without us hard-coding which transactions are flagged.
 */

const COUNTERPARTIES_CLEAN = [
  "Stripe Inc.", "AWS", "Salesforce", "Microsoft", "Apple Cash",
  "Vendor Logistics LLC", "Office Depot", "United Healthcare",
];

const COUNTERPARTIES_BUSINESS = [
  "Global Imports Ltd.", "BluePeak Solutions", "Tradewind Partners",
  "Apex Commodities", "Westwind Capital", "Atlas Logistics",
  "Peregrine Industries", "Maritime Shipping Co.",
];

const COUNTERPARTIES_SHELL = [
  "Crescent Holdings BV", "Ironwood Group Ltd", "Silverline FZE",
  "Sandstone Ventures Ltd", "Helios Energy Group", "Phoenix Trading FZE",
];

const FATF_GREY_LIST = ["KY", "CY", "MU", "PA", "VG", "BS", "AE"];
const SANCTIONED_ADJACENT = ["RU", "IR", "SY", "KP"];
const NORMAL_COUNTRIES = ["US", "GB", "DE", "JP", "SG", "CA", "AU", "FR", "NL", "IE"];

const CHANNELS: TxChannel[] = ["wire", "ach", "card", "crypto", "internal"];
const CHANNEL_WEIGHTS_BUSINESS = [40, 30, 5, 10, 15];   // wire-heavy
const CHANNEL_WEIGHTS_INDIVIDUAL = [10, 25, 50, 5, 10]; // card-heavy

function pickWeighted<T>(rand: () => number, items: T[], weights: number[]): T {
  const total = weights.reduce((s, w) => s + w, 0);
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function pickFrom<T>(rand: () => number, arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}

interface TxSpec {
  amountUsd: number;
  channel: TxChannel;
  type: TxType;
  counterpartyName: string;
  counterpartyId: string;
  originCountry?: string;
  destinationCountry?: string;
  daysAgo: number;
  hourOfDay: number;       // 0-23, drives the "off-hours" rule
}

function counterpartyId(rand: () => number): string {
  return `cpt_${Math.floor(rand() * 1_000_000).toString(36)}`;
}

/**
 * Generate transaction specs for one customer based on their profile.
 * The patterns embedded here are what the rule engine will detect.
 */
function generateTxSpecsForCustomer(
  customer: SeededCustomer,
  rand: () => number,
  txCount: number
): TxSpec[] {
  const specs: TxSpec[] = [];
  const isBusiness = customer.type === "business";
  const channelWeights = isBusiness ? CHANNEL_WEIGHTS_BUSINESS : CHANNEL_WEIGHTS_INDIVIDUAL;
  const counterpartyPool = isBusiness ? COUNTERPARTIES_BUSINESS : COUNTERPARTIES_CLEAN;

  // Base layer: normal-looking transactions for everyone
  const normalCount = Math.floor(txCount * (customer._profile === "high_risk" ? 0.55 : 0.85));
  for (let i = 0; i < normalCount; i++) {
    const baseAmount = Math.exp(rand() * 8 + 4); // ~55 to ~165K, log-normal
    specs.push({
      amountUsd: Math.round(baseAmount * 100) / 100,
      channel: pickWeighted(rand, CHANNELS, channelWeights),
      type: pickWeighted(rand, ["debit", "credit", "transfer"] as TxType[], [50, 30, 20]),
      counterpartyName: pickFrom(rand, counterpartyPool),
      counterpartyId: counterpartyId(rand),
      originCountry: customer.countryCode,
      destinationCountry: pickFrom(rand, NORMAL_COUNTRIES),
      daysAgo: Math.floor(rand() * 90),
      hourOfDay: 8 + Math.floor(rand() * 11), // business hours mostly
    });
  }

  // ---- Pattern injection per profile ----

  if (customer._profile === "high_risk") {
    // STRUCTURING PATTERN: 8-14 transactions in $9,000-$9,950 range,
    // clustered in a single 6-12 hour window in the last 14 days
    const structuringCount = 8 + Math.floor(rand() * 7);
    const burstDay = 1 + Math.floor(rand() * 14);
    const burstStartHour = 9 + Math.floor(rand() * 6);
    for (let i = 0; i < structuringCount; i++) {
      specs.push({
        amountUsd: 9000 + Math.floor(rand() * 950),
        channel: "wire",
        type: "debit",
        counterpartyName: pickFrom(rand, COUNTERPARTIES_SHELL),
        counterpartyId: counterpartyId(rand),
        originCountry: customer.countryCode,
        destinationCountry: pickFrom(rand, FATF_GREY_LIST),
        daysAgo: burstDay,
        hourOfDay: (burstStartHour + i * 0.4) % 24,
      });
    }

    // ROUND-TRIP: 3 outbound followed by 3 inbound from related parties,
    // 2-7 days apart, total nets to ~$50k difference
    if (rand() > 0.4) {
      const rtAmount = 50_000 + rand() * 200_000;
      const rtDay = 5 + Math.floor(rand() * 10);
      for (let leg = 0; leg < 6; leg++) {
        specs.push({
          amountUsd: Math.round(rtAmount * (0.95 + rand() * 0.1) * 100) / 100,
          channel: "wire",
          type: leg < 3 ? "debit" : "credit",
          counterpartyName: pickFrom(rand, COUNTERPARTIES_SHELL),
          counterpartyId: counterpartyId(rand),
          originCountry: customer.countryCode,
          destinationCountry: pickFrom(rand, FATF_GREY_LIST),
          daysAgo: rtDay - leg,
          hourOfDay: 14 + Math.floor(rand() * 5),
        });
      }
    }
  }

  if (customer._profile === "high_risk" || customer.sanctionsHit) {
    // SANCTIONED CORRIDOR: 1-4 transactions to/from sanctioned-adjacent countries
    const corridorCount = 1 + Math.floor(rand() * 4);
    for (let i = 0; i < corridorCount; i++) {
      specs.push({
        amountUsd: 25_000 + rand() * 200_000,
        channel: "wire",
        type: "debit",
        counterpartyName: pickFrom(rand, COUNTERPARTIES_SHELL),
        counterpartyId: counterpartyId(rand),
        originCountry: customer.countryCode,
        destinationCountry: pickFrom(rand, SANCTIONED_ADJACENT),
        daysAgo: 1 + Math.floor(rand() * 28),
        hourOfDay: 2 + Math.floor(rand() * 5), // off-hours
      });
    }
  }

  if (customer._profile === "elevated") {
    // OFF-HOURS BURST: a handful of late-night / early-morning transactions
    const offHoursCount = 3 + Math.floor(rand() * 5);
    for (let i = 0; i < offHoursCount; i++) {
      specs.push({
        amountUsd: 8_000 + rand() * 25_000,
        channel: "wire",
        type: "debit",
        counterpartyName: pickFrom(rand, COUNTERPARTIES_BUSINESS),
        counterpartyId: counterpartyId(rand),
        originCountry: customer.countryCode,
        destinationCountry: pickFrom(rand, [...NORMAL_COUNTRIES, ...FATF_GREY_LIST]),
        daysAgo: Math.floor(rand() * 21),
        hourOfDay: pickFrom(rand, [1, 2, 3, 23]),
      });
    }
  }

  return specs;
}

/**
 * Build all transactions for the seed dataset.
 *
 * IMPORTANT: This produces specs only. Status, riskScore, and flaggedReason
 * are NOT set here — those are computed by lib/aml/rule-engine.ts in the
 * next step. That keeps the data generation honest: scores derive from rules,
 * not from random number generators.
 */
export function buildTransactions(customers: SeededCustomer[]): Transaction[] {
  const rand = seedRandom(2026_04_26 + 1);
  const now = Date.now();
  const transactions: Transaction[] = [];
  let txCounter = 1;

  customers.forEach((customer) => {
    const baseTxCount =
      customer._profile === "clean"     ? 30 + Math.floor(rand() * 20) :
      customer._profile === "normal"    ? 50 + Math.floor(rand() * 40) :
      customer._profile === "elevated"  ? 60 + Math.floor(rand() * 40) :
                                          80 + Math.floor(rand() * 50);

    const specs = generateTxSpecsForCustomer(customer, rand, baseTxCount);

    specs.forEach((spec) => {
      const occurredAt = new Date(
        now - spec.daysAgo * 86_400_000 - (24 - spec.hourOfDay) * 3_600_000
      ).toISOString();

      transactions.push({
        id: `txn_${String(txCounter++).padStart(7, "0")}`,
        customerId: customer.id,
        counterpartyName: spec.counterpartyName,
        counterpartyId: spec.counterpartyId,
        amount: { amount: spec.amountUsd, currency: "USD" },
        amountUsd: spec.amountUsd,
        channel: spec.channel,
        type: spec.type,
        status: "cleared",        // default — rule engine will reassign
        riskScore: 0,             // default — rule engine will compute
        occurredAt,
        originCountry: spec.originCountry,
        destinationCountry: spec.destinationCountry,
      });
    });
  });

  // Sort newest first — matches what real query returns and helps debug seeds
  transactions.sort(
    (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime()
  );

  return transactions;
}
