"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeftRight, Globe, AlertOctagon, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RiskBandBadge } from "@/features/kyc";
import { cn } from "@/lib/utils";
import type { NetworkGraph, NetworkNode } from "../types";

interface NetworkNodePanelProps {
  graph: NetworkGraph;
  selected: NetworkNode | null;
}

const KIND_LABEL: Record<NetworkNode["kind"], string> = {
  customer: "Customer",
  counterparty: "Counterparty",
  shell: "Shell entity",
  intermediary: "Intermediary",
  high_risk: "High-risk entity",
};

export function NetworkNodePanel({ graph, selected }: NetworkNodePanelProps) {
  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader>
        <CardTitle className="text-h3">Selection</CardTitle>
      </CardHeader>
      <CardContent>
        <AnimatePresence mode="wait">
          {selected ? (
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="space-y-3"
            >
              <div>
                <p className="text-xs uppercase tracking-wide text-fg-muted font-medium">
                  {KIND_LABEL[selected.kind]}
                </p>
                <p className="text-sm font-semibold text-fg mt-0.5">{selected.label}</p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <RiskBandBadge band={selected.riskBand} score={selected.riskScore} />
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-subtle text-[11px] text-fg-secondary">
                  <Globe className="h-3 w-3" />
                  {selected.countryCode}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <Stat
                  icon={ArrowLeftRight}
                  label="Total flow"
                  value={`$${(selected.totalFlow / 1000).toFixed(0)}K`}
                />
                <Stat
                  icon={AlertOctagon}
                  label="Open alerts"
                  value={selected.alertCount.toString()}
                  tone={selected.alertCount > 0 ? "critical" : "default"}
                />
              </div>

              {/* Connected edges */}
              <div className="pt-3 border-t border-border-subtle">
                <p className="text-xs font-medium text-fg mb-1.5">Connections</p>
                <div className="space-y-1">
                  {graph.edges
                    .filter((e) => e.source === selected.id || e.target === selected.id)
                    .map((e, i) => {
                      const otherId = e.source === selected.id ? e.target : e.source;
                      const other = graph.nodes.find((n) => n.id === otherId);
                      const direction = e.source === selected.id ? "→" : "←";
                      return (
                        <div
                          key={i}
                          className={cn(
                            "flex items-center gap-2 px-2 py-1 rounded text-[11px]",
                            e.flagged && "bg-risk-critical-bg/40"
                          )}
                        >
                          <span className="text-fg-muted shrink-0">{direction}</span>
                          <span className="flex-1 truncate text-fg">{other?.label}</span>
                          <span className="text-fg-secondary tabular shrink-0">
                            ${(e.totalAmount / 1000).toFixed(0)}K
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>

              <Button variant="outline" size="sm" className="w-full">
                Open profile
                <ExternalLink className="h-3 w-3 ml-1.5" />
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-6"
            >
              <p className="text-sm text-fg-secondary">Click any node in the graph to inspect</p>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}

function Stat({
  icon: Icon, label, value, tone = "default",
}: {
  icon: typeof ArrowLeftRight;
  label: string;
  value: string;
  tone?: "default" | "critical";
}) {
  return (
    <div className="rounded-md bg-subtle/50 border border-border-subtle p-2">
      <div className="flex items-center gap-1 text-fg-muted text-[10px] uppercase tracking-wide font-medium mb-1">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p
        className={cn(
          "text-sm font-semibold tabular",
          tone === "critical" ? "text-risk-critical" : "text-fg"
        )}
      >
        {value}
      </p>
    </div>
  );
}
