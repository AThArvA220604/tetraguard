"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  ScreeningForm,
  ScreeningResultPanel,
  ScreeningHistory,
} from "@/features/sanctions";
import type { ScreeningResult } from "@/features/sanctions";

export default function SanctionsPage() {
  const [activeResult, setActiveResult] = useState<ScreeningResult | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sanctions screening"
        subtitle="Screen entities against OFAC, UN, EU, UK HMT, PEP, and adverse-media watchlists."
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start">
        <div className="space-y-4">
          <ScreeningForm onResult={setActiveResult} />
          {activeResult && <ScreeningResultPanel result={activeResult} />}
        </div>
        <div>
          <ScreeningHistory
            onSelect={setActiveResult}
            selectedId={activeResult?.id}
          />
        </div>
      </div>
    </div>
  );
}
