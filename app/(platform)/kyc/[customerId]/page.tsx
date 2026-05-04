import type { Metadata } from "next";
import { KycCustomerDetail } from "@/features/kyc";

export const metadata: Metadata = { title: "KYC customer" };

export default function KycCustomerPage({ params }: { params: { customerId: string } }) {
  return <KycCustomerDetail id={params.customerId} />;
}
