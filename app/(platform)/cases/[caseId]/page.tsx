import type { Metadata } from "next";
import { CaseDetail } from "@/features/cases";

export const metadata: Metadata = { title: "Case detail" };

export default function CaseDetailPage({ params }: { params: { caseId: string } }) {
  return <CaseDetail id={params.caseId} />;
}
