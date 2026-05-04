import type { RiskBand } from "@/types";

export type EntityKind = "customer" | "counterparty" | "shell" | "intermediary" | "high_risk";

export interface NetworkNode {
  id: string;
  label: string;
  kind: EntityKind;
  riskBand: RiskBand;
  riskScore: number;
  totalFlow: number;          // total $ flow through this node in window
  alertCount: number;
  countryCode: string;
}

export interface NetworkEdge {
  source: string;             // node id
  target: string;
  totalAmount: number;        // total $ flow on this edge
  txCount: number;
  flagged: boolean;
}

export interface NetworkGraph {
  rootId: string;
  nodes: NetworkNode[];
  edges: NetworkEdge[];
}
