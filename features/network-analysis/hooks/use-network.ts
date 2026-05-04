"use client";

import { useQuery } from "@tanstack/react-query";
import { networkService } from "../services/network.service";

export const networkKeys = {
  graph: (rootId?: string) => ["network", "graph", rootId ?? "root"] as const,
};

export function useNetworkGraph(rootId?: string) {
  return useQuery({
    queryKey: networkKeys.graph(rootId),
    queryFn: ({ signal }) => networkService.graph(rootId, signal),
    staleTime: 60_000,
  });
}
