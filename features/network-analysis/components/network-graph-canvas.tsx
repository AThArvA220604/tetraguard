"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { computeLayout, type PositionedNode } from "../lib/force-layout";
import { RISK_TOKENS } from "@/lib/risk";
import { cn } from "@/lib/utils";
import type { NetworkEdge, NetworkGraph, NetworkNode } from "../types";

interface NetworkGraphCanvasProps {
  graph: NetworkGraph;
  width?: number;
  height?: number;
  selectedId?: string;
  onSelect: (node: NetworkNode | null) => void;
}

const KIND_STYLE: Record<NetworkNode["kind"], { stroke: string; label: string }> = {
  customer: { stroke: "rgb(var(--brand-500))", label: "Customer" },
  counterparty: { stroke: "rgb(var(--fg-muted))", label: "Counterparty" },
  shell: { stroke: "rgb(var(--risk-high))", label: "Shell" },
  intermediary: { stroke: "rgb(var(--risk-medium))", label: "Intermediary" },
  high_risk: { stroke: "rgb(var(--risk-critical))", label: "High-risk" },
};

export function NetworkGraphCanvas({
  graph, width = 720, height = 520, selectedId, onSelect,
}: NetworkGraphCanvasProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const positioned = useMemo(
    () => computeLayout(graph.nodes, graph.edges, { width, height, rootId: graph.rootId }),
    [graph.nodes, graph.edges, graph.rootId, width, height]
  );
  const idToNode = useMemo(() => {
    const m = new Map<string, PositionedNode>();
    positioned.forEach((n) => m.set(n.id, n));
    return m;
  }, [positioned]);

  // Edge weight scaling for stroke width
  const maxEdgeAmount = Math.max(...graph.edges.map((e) => e.totalAmount), 1);

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-border-subtle bg-surface">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block"
        onClick={(e) => {
          // Click background → deselect
          if (e.target === svgRef.current) onSelect(null);
        }}
        role="img"
        aria-label="Entity relationship network"
      >
        <defs>
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="rgb(var(--fg-muted))" />
          </marker>
          <marker
            id="arrow-flagged"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="rgb(var(--risk-critical))" />
          </marker>
        </defs>

        {/* Edges */}
        <g>
          {graph.edges.map((edge, i) => {
            const a = idToNode.get(edge.source);
            const b = idToNode.get(edge.target);
            if (!a || !b) return null;
            // Trim to node radius so the arrow doesn't overlap the circle
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            const ux = dx / len;
            const uy = dy / len;
            const x1 = a.x + ux * a.radius;
            const y1 = a.y + uy * a.radius;
            const x2 = b.x - ux * (b.radius + 4);
            const y2 = b.y - uy * (b.radius + 4);
            const stroke = edge.flagged ? "rgb(var(--risk-critical))" : "rgb(var(--border-strong))";
            const opacity = edge.flagged ? 0.65 : 0.4;
            const widthPx = 1 + (edge.totalAmount / maxEdgeAmount) * 3;
            const isInvolvedInSelection =
              selectedId && (selectedId === edge.source || selectedId === edge.target);
            return (
              <motion.line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={stroke}
                strokeWidth={widthPx}
                strokeOpacity={selectedId && !isInvolvedInSelection ? 0.15 : opacity}
                strokeLinecap="round"
                markerEnd={`url(#${edge.flagged ? "arrow-flagged" : "arrow"})`}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.6, delay: i * 0.02, ease: [0.16, 1, 0.3, 1] }}
              />
            );
          })}
        </g>

        {/* Nodes */}
        <g>
          {positioned.map((n, i) => {
            const tokens = RISK_TOKENS[n.riskBand];
            const fill = `rgb(var(--risk-${n.riskBand}))`;
            const isHovered = hoveredId === n.id;
            const isSelected = selectedId === n.id;
            const isDimmed = selectedId && !isSelected && !isInNeighborhood(n.id, graph, selectedId);
            return (
              <motion.g
                key={n.id}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{
                  opacity: isDimmed ? 0.3 : 1,
                  scale: isHovered || isSelected ? 1.08 : 1,
                }}
                transition={{ duration: 0.25, delay: i * 0.03 }}
                style={{ transformOrigin: `${n.x}px ${n.y}px`, cursor: "pointer" }}
                onMouseEnter={() => setHoveredId(n.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(n);
                }}
              >
                {/* Halo for high-risk */}
                {(n.riskBand === "critical" || n.riskBand === "high") && (
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={n.radius + 6}
                    fill={fill}
                    opacity={0.18}
                  />
                )}
                {/* Node body */}
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.radius}
                  fill="rgb(var(--bg-surface))"
                  stroke={fill}
                  strokeWidth={isSelected ? 3 : 2}
                />
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.radius - 5}
                  fill={fill}
                  fillOpacity={0.85}
                />
                {/* Selection outer ring */}
                {isSelected && (
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={n.radius + 4}
                    fill="none"
                    stroke="rgb(var(--brand-500))"
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                  />
                )}
                {/* Country code chip */}
                <text
                  x={n.x}
                  y={n.y + 1}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="9"
                  fontWeight="600"
                  fill="rgb(var(--fg-on-risk))"
                  pointerEvents="none"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {n.countryCode}
                </text>
                {/* Label */}
                {(isHovered || isSelected || n.id === graph.rootId) && (
                  <text
                    x={n.x}
                    y={n.y + n.radius + 14}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="500"
                    fill="rgb(var(--fg-primary))"
                    pointerEvents="none"
                  >
                    {n.label.length > 26 ? n.label.slice(0, 24) + "…" : n.label}
                  </text>
                )}
              </motion.g>
            );
          })}
        </g>
      </svg>

      {/* Hover tooltip */}
      {hoveredId && (() => {
        const n = idToNode.get(hoveredId);
        if (!n) return null;
        const tokens = RISK_TOKENS[n.riskBand];
        const tooltipX = Math.min(width - 200, n.x + 14);
        const tooltipY = Math.min(height - 100, n.y + 14);
        return (
          <div
            className="absolute pointer-events-none z-10 rounded-md border border-border-subtle bg-overlay shadow-md p-2.5 text-xs min-w-[180px]"
            style={{
              left: `${(tooltipX / width) * 100}%`,
              top: `${(tooltipY / height) * 100}%`,
            }}
          >
            <p className="font-medium text-fg mb-0.5">{n.label}</p>
            <p className="text-fg-muted text-[11px] mb-2">
              {KIND_STYLE[n.kind].label} · {n.countryCode}
            </p>
            <div className="space-y-0.5 tabular">
              <div className="flex justify-between gap-3">
                <span className="text-fg-muted">Risk score</span>
                <span className={cn("font-medium", tokens.text)}>{n.riskScore}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-fg-muted">Total flow</span>
                <span className="text-fg font-medium">${(n.totalFlow / 1000).toFixed(0)}K</span>
              </div>
              {n.alertCount > 0 && (
                <div className="flex justify-between gap-3">
                  <span className="text-fg-muted">Alerts</span>
                  <span className="text-risk-high font-medium">{n.alertCount}</span>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

function isInNeighborhood(nodeId: string, graph: NetworkGraph, selectedId: string): boolean {
  if (nodeId === selectedId) return true;
  return graph.edges.some(
    (e) =>
      (e.source === selectedId && e.target === nodeId) ||
      (e.target === selectedId && e.source === nodeId)
  );
}
