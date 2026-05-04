import type { Metadata } from "next";
import { ExplainabilityView } from "@/features/sentinel-ai";

export const metadata: Metadata = { title: "Prediction explanation" };

export default function ExplainPage({ params }: { params: { predictionId: string } }) {
  return <ExplainabilityView insightId={params.predictionId} />;
}
