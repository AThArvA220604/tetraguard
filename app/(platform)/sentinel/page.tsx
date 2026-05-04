import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { LiveStatusPill } from "@/components/states/live-status-pill";
import { InsightsFeed, SentinelChat } from "@/features/sentinel-ai";

export const metadata: Metadata = {
  title: "SentinelX",
  description: "AI-powered AML insights, explainability, and conversational investigation.",
};

export default function SentinelPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="SentinelX"
        subtitle="Patterns surfaced by the AI engine, explainability for every decision, and a conversational analyst."
        badge={<LiveStatusPill />}
      />

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_420px] gap-4 items-start">
        <InsightsFeed />
        <div className="xl:sticky xl:top-20 h-[calc(100vh-9rem)]">
          <SentinelChat />
        </div>
      </div>
    </div>
  );
}
