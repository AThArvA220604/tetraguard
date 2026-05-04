import type { NetworkEdge, NetworkNode } from "../types";

export interface PositionedNode extends NetworkNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface LayoutOptions {
  width: number;
  height: number;
  iterations?: number;
  rootId?: string;
}

/**
 * Lightweight force-directed graph layout.
 *
 * Three forces:
 *   1. Repulsion between every node pair (Coulomb-like)
 *   2. Attraction along each edge (spring)
 *   3. Centering pull toward (cx, cy)
 *
 * Plus simple velocity damping. Runs synchronously for `iterations` steps,
 * which is fine for graphs under ~200 nodes. Deterministic given the same input.
 */
export function computeLayout(
  nodes: NetworkNode[],
  edges: NetworkEdge[],
  opts: LayoutOptions
): PositionedNode[] {
  const { width, height, iterations = 250, rootId } = opts;
  const cx = width / 2;
  const cy = height / 2;

  // Seed positions in a circle so the simulation has a non-degenerate start
  const positioned: PositionedNode[] = nodes.map((n, i) => {
    const angle = (i / nodes.length) * Math.PI * 2;
    const r = Math.min(width, height) * 0.32;
    return {
      ...n,
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
      vx: 0,
      vy: 0,
      radius: nodeRadius(n),
    };
  });

  // Pin the root at the centre
  if (rootId) {
    const root = positioned.find((n) => n.id === rootId);
    if (root) {
      root.x = cx;
      root.y = cy;
    }
  }

  const REPULSION = 5500;     // node-pair strength
  const SPRING_K = 0.04;      // edge spring constant
  const SPRING_LEN = 130;     // ideal edge length
  const CENTER_K = 0.005;     // centring pull
  const DAMPING = 0.84;

  const idToIdx = new Map(positioned.map((n, i) => [n.id, i]));

  for (let step = 0; step < iterations; step++) {
    // Repulsion (n²)
    for (let i = 0; i < positioned.length; i++) {
      for (let j = i + 1; j < positioned.length; j++) {
        const a = positioned[i];
        const b = positioned[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.sqrt(dx * dx + dy * dy) || 1;
        // Add node radii so larger nodes don't overlap
        const minDist = a.radius + b.radius + 6;
        if (dist < minDist) dist = minDist;
        const force = REPULSION / (dist * dist);
        dx /= dist;
        dy /= dist;
        a.vx -= dx * force;
        a.vy -= dy * force;
        b.vx += dx * force;
        b.vy += dy * force;
      }
    }

    // Spring along edges
    for (const e of edges) {
      const a = positioned[idToIdx.get(e.source) ?? -1];
      const b = positioned[idToIdx.get(e.target) ?? -1];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const displacement = dist - SPRING_LEN;
      const force = SPRING_K * displacement;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    }

    // Centring + damping + integrate
    for (const n of positioned) {
      n.vx += (cx - n.x) * CENTER_K;
      n.vy += (cy - n.y) * CENTER_K;
      n.vx *= DAMPING;
      n.vy *= DAMPING;
      // Pin root
      if (rootId && n.id === rootId) continue;
      n.x += n.vx;
      n.y += n.vy;
      // Soft viewport clamp
      const margin = n.radius + 12;
      n.x = Math.max(margin, Math.min(width - margin, n.x));
      n.y = Math.max(margin, Math.min(height - margin, n.y));
    }
  }

  return positioned;
}

function nodeRadius(n: NetworkNode): number {
  // Radius scales with $ flow (log) — bigger spenders, bigger node
  const log = Math.log10(Math.max(1, n.totalFlow));
  return Math.max(14, Math.min(34, 10 + log * 3));
}
