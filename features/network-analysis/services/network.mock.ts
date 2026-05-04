import { bandFromScore } from "@/lib/risk";
import { SEED, seedQueries } from "@/lib/seed";
import type { NetworkEdge, NetworkGraph, NetworkNode } from "../types";

/**
 * Network graph for the demo — now reads from SEED.
 *
 * The graph is hand-curated (which makes for a clean visual story) but each
 * node is anchored to a real customer in SEED.customers, so the IDs match
 * what the rest of the platform shows. That means a future "click node →
 * navigate to customer" wiring works without a translation layer.
 *
 * The 11-node shape is deliberate: enough to look interesting, small enough
 * to render cleanly with the custom force-directed renderer.
 */

interface NodeSpec {
  legalName: string;
  kind: NetworkNode["kind"];
}

// The shell-ring story: Aurora at center, 5 shell entities around,
// 1 intermediary, 1 sanctioned terminal, 2 clean counterparties.
// Names must match SEED customers — if the seed changes, this stays in sync.
const NETWORK_SPEC: NodeSpec[] = [
  { legalName: "Aurora Capital Partners",   kind: "customer" },         // root
  { legalName: "Sigma Industries Pvt Ltd",  kind: "counterparty" },     // clean direct
  { legalName: "Northwind Logistics",       kind: "counterparty" },     // clean direct
  { legalName: "Crescent Holdings BV",      kind: "shell" },
  { legalName: "Tradewind Partners SA",     kind: "shell" },
  { legalName: "Ironwood Group Ltd",        kind: "shell" },
  { legalName: "Silverline FZE",            kind: "shell" },
  { legalName: "Apex Commodities",          kind: "shell" },
  { legalName: "Westwind Capital",          kind: "intermediary" },
  { legalName: "Sandstone Ventures Ltd",    kind: "high_risk" },
];

export function buildMockNetwork(): NetworkGraph {
  // Resolve each spec entry to a real seeded customer so we get authoritative
  // risk scores, alert counts, and country codes.
  const nodes: NetworkNode[] = NETWORK_SPEC.map((spec) => {
    const customer = SEED.customers.find((c) => c.legalName === spec.legalName);
    if (!customer) {
      // Fallback for any spec entries that aren't in SEED yet — shouldn't happen
      return {
        id: `n_${spec.legalName.replace(/\s+/g, "_")}`,
        label: spec.legalName,
        kind: spec.kind,
        riskScore: 50,
        riskBand: bandFromScore(50),
        totalFlow: 1_000_000,
        alertCount: 0,
        countryCode: "??",
      };
    }
    const txs = seedQueries.transactionsByCustomerId(customer.id);
    const alerts = seedQueries.alertsByCustomerId(customer.id);
    const totalFlow = txs.reduce((s, t) => s + t.amountUsd, 0);

    return {
      id: customer.id,                            // real customer ID
      label: customer.legalName,
      kind: spec.kind,
      riskScore: customer.currentRiskScore,
      riskBand: customer.currentRiskBand,
      totalFlow,
      alertCount: alerts.length,
      countryCode: customer.countryCode,
    };
  });

  // Build edges using the real customer IDs from above.
  const idByLabel = new Map(nodes.map((n) => [n.label, n.id]));
  const get = (label: string) => idByLabel.get(label) ?? label;

  const edges: NetworkEdge[] = [
    // Customer to direct counterparties
    { source: get("Aurora Capital Partners"), target: get("Sigma Industries Pvt Ltd"), totalAmount: 1_200_000, txCount: 14, flagged: false },
    { source: get("Aurora Capital Partners"), target: get("Northwind Logistics"),      totalAmount: 450_000,   txCount: 8,  flagged: false },

    // Customer routing through the shell ring
    { source: get("Aurora Capital Partners"), target: get("Crescent Holdings BV"),     totalAmount: 2_100_000, txCount: 18, flagged: true },
    { source: get("Aurora Capital Partners"), target: get("Tradewind Partners SA"),    totalAmount: 1_800_000, txCount: 14, flagged: true },

    // Shell ring internal cycle
    { source: get("Crescent Holdings BV"),    target: get("Tradewind Partners SA"),    totalAmount: 950_000,   txCount: 7,  flagged: true },
    { source: get("Tradewind Partners SA"),   target: get("Ironwood Group Ltd"),       totalAmount: 1_400_000, txCount: 9,  flagged: true },
    { source: get("Ironwood Group Ltd"),      target: get("Silverline FZE"),           totalAmount: 1_350_000, txCount: 8,  flagged: true },
    { source: get("Silverline FZE"),          target: get("Apex Commodities"),         totalAmount: 1_650_000, txCount: 11, flagged: true },
    { source: get("Apex Commodities"),        target: get("Crescent Holdings BV"),     totalAmount: 750_000,   txCount: 5,  flagged: true },

    // Through intermediary
    { source: get("Silverline FZE"),          target: get("Westwind Capital"),         totalAmount: 1_200_000, txCount: 6,  flagged: true },
    { source: get("Westwind Capital"),        target: get("Sandstone Ventures Ltd"),   totalAmount: 2_800_000, txCount: 12, flagged: true },

    // Round-trip back to customer (the smoking gun)
    { source: get("Sandstone Ventures Ltd"),  target: get("Aurora Capital Partners"),  totalAmount: 720_000,   txCount: 4,  flagged: true },
  ];

  return {
    rootId: get("Aurora Capital Partners"),
    nodes,
    edges,
  };
}
