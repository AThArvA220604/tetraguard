"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/states/skeleton";
import { ErrorState } from "@/components/states/error-state";
import {
  useNetworkGraph,
  NetworkGraphCanvas,
  NetworkLegend,
  NetworkNodePanel,
  type NetworkNode,
} from "@/features/network-analysis";

export default function NetworkPage() {
  const { data, isLoading, isError, refetch } = useNetworkGraph();
  const [selected, setSelected] = useState<NetworkNode | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Network analysis"
        subtitle="Entity-relationship graph and money-flow tracing for current investigations."
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium bg-brand-50 dark:bg-brand-50/40 text-brand-700 dark:text-brand-500 border border-brand-500/20">
            <Sparkles className="h-3 w-3" />
            SentinelX-discovered ring
          </span>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 items-start">
        <div>
          {isLoading ? (
            <Skeleton className="h-[520px] w-full rounded-xl" />
          ) : isError || !data ? (
            <div className="rounded-xl border border-border-subtle bg-surface">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : (
            <NetworkGraphCanvas
              graph={data}
              selectedId={selected?.id}
              onSelect={setSelected}
            />
          )}
        </div>

        <div className="space-y-4">
          {data && <NetworkNodePanel graph={data} selected={selected} />}
          <NetworkLegend />
        </div>
      </div>
    </div>
  );
}
