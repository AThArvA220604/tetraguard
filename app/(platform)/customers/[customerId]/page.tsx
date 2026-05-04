import type { Metadata } from "next";
import { CustomerProfile } from "@/features/customers";

export const metadata: Metadata = { title: "Customer profile" };

export default function CustomerProfilePage({ params }: { params: { customerId: string } }) {
  return <CustomerProfile customerId={params.customerId} />;
}
