import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { TransactionsTable, TransactionFilters } from "@/features/transactions";

export const metadata: Metadata = {
  title: "Transactions",
  description: "Review and investigate all transactions in real time.",
};

export default function TransactionsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        subtitle="Search, filter, and investigate transactions across all monitored entities."
      />
      <TransactionFilters />
      <TransactionsTable />
    </div>
  );
}
