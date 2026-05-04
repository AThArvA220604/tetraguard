import type { Metadata } from "next";
import { TransactionDetail } from "@/features/transactions";

export const metadata: Metadata = {
  title: "Transaction detail",
};

export default function TransactionDetailPage({ params }: { params: { txId: string } }) {
  return <TransactionDetail id={params.txId} />;
}
