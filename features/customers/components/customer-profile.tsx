"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Building2,
  User as UserIcon,
  MapPin,
  CalendarDays,
  Shield,
  AlertTriangle,
  Briefcase,
  ScrollText,
  ExternalLink,
  Sparkles,
  Network,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/states/error-state";
import { seedQueries } from "@/lib/seed";
import { formatMoney, formatRelativeTime, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { RiskBandBadge } from "@/features/kyc/components/risk-band-badge";
import { KycStatusPill } from "@/features/kyc/components/kyc-status-pill";
import { TxStatusPill } from "@/features/transactions/components/tx-status-pill";
import { SeverityBadge } from "@/features/alerts/components/severity-badge";
import { AlertStatusPill } from "@/features/alerts/components/alert-status-pill";
import { CasePriorityPill } from "@/features/cases/components/case-priority-pill";
import { CaseStatePill } from "@/features/cases/components/case-state-pill";

interface CustomerProfileProps {
  customerId: string;
}

/**
 * The customer profile page.
 *
 * This is the page that earns the platform's "this is a real system" badge.
 * Every other module (transactions, alerts, cases, kyc) is a queue or list.
 * This page is the OPPOSITE orientation — pivot around one entity, see
 * everything about it. That's how investigators actually work in practice.
 *
 * Reads exclusively from seedQueries — no API call, no loading state needed,
 * because this is derived data over the same SEED that drives every other
 * page. Single source of truth in action.
 */
export function CustomerProfile({ customerId }: CustomerProfileProps) {
  const customer = seedQueries.customerById(customerId);

  if (!customer) {
    return (
      <ErrorState
        title="Customer not found"
        message={`No customer with ID ${customerId} exists in the platform.`}
      />
    );
  }

  const transactions = seedQueries.transactionsByCustomerId(customer.id);
  const alerts = seedQueries.alertsByCustomerId(customer.id);
  const cases = seedQueries.casesByCustomerId(customer.id);

  // Aggregate stats
  const totalVolumeUsd = transactions.reduce((s, t) => s + t.amountUsd, 0);
  const flaggedCount = transactions.filter((t) => t.status !== "cleared").length;
  const flaggedVolume = transactions
    .filter((t) => t.status !== "cleared")
    .reduce((s, t) => s + t.amountUsd, 0);
  const openAlerts = alerts.filter(
    (a) => a.status === "open" || a.status === "investigating" || a.status === "escalated"
  ).length;
  const openCases = cases.filter((c) => c.state !== "closed" && c.state !== "resolved").length;

  // The 5 most recent items in each domain — keeps the page scannable
  const recentTransactions = transactions.slice(0, 5);
  const recentAlerts = alerts.slice(0, 5);

  // Top firing rule across this customer's alerts (drives the AI summary)
  const ruleCounts = new Map<string, { count: number; ruleName: string }>();
  alerts.forEach((a) => {
    const e = ruleCounts.get(a.ruleId) ?? { count: 0, ruleName: a.ruleName };
    e.count++;
    ruleCounts.set(a.ruleId, e);
  });
  const topRule = Array.from(ruleCounts.entries()).sort((a, b) => b[1].count - a[1].count)[0];

  const Icon = customer.type === "individual" ? UserIcon : Building2;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header */}
      <div>
        <Link
          href="/kyc"
          className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg transition-colors mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to KYC queue
        </Link>

        <div className="flex items-start gap-4 flex-wrap">
          <div className="h-12 w-12 rounded-xl bg-subtle flex items-center justify-center shrink-0">
            <Icon className="h-6 w-6 text-fg-secondary" strokeWidth={1.5} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-3 flex-wrap">
              <h1 className="text-h1 font-semibold text-fg">{customer.legalName}</h1>
              <span className="font-mono text-xs text-fg-muted">{customer.id}</span>
            </div>
            <div className="mt-1.5 flex items-center gap-3 flex-wrap text-sm text-fg-secondary">
              <span className="capitalize">{customer.type}</span>
              <span className="text-fg-muted">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {customer.countryCode}
              </span>
              <span className="text-fg-muted">·</span>
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5" />
                Customer since {formatDate(customer.createdAt)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <RiskBandBadge band={customer.currentRiskBand} score={customer.currentRiskScore} />
            <KycStatusPill status={customer.kycStatus} />
            {customer.sanctionsHit && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded-full bg-risk-critical-bg text-risk-critical border border-risk-critical/30">
                <Shield className="h-3 w-3" />
                Sanctions hit
              </span>
            )}
            {customer.pepStatus && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded-full bg-risk-high-bg text-risk-high border border-risk-high/20">
                PEP
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stats strip — at-a-glance numbers across all domains */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <StatCard
          label="Transactions"
          value={transactions.length.toString()}
          sub={`${formatMoney({ amount: totalVolumeUsd, currency: "USD" }, { compact: true })} volume`}
          icon={ScrollText}
        />
        <StatCard
          label="Flagged transactions"
          value={flaggedCount.toString()}
          sub={`${formatMoney({ amount: flaggedVolume, currency: "USD" }, { compact: true })} flagged`}
          icon={AlertTriangle}
          tone={flaggedCount > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Open alerts"
          value={openAlerts.toString()}
          sub={`${alerts.length} total`}
          icon={AlertTriangle}
          tone={openAlerts > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Active cases"
          value={openCases.toString()}
          sub={`${cases.length} total`}
          icon={Briefcase}
          tone={openCases > 0 ? "danger" : "default"}
        />
      </div>

      {/* AI summary — only renders when there's something to say */}
      {(alerts.length > 0 || customer.sanctionsHit || customer._notes) && (
        <Card className="bg-surface border-brand-500/20 bg-gradient-to-br from-brand-50/40 to-transparent dark:from-brand-50/10">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="h-7 w-7 rounded-md bg-brand-500/10 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="h-3.5 w-3.5 text-brand-600 dark:text-brand-500" />
              </div>
              <div className="flex-1 min-w-0 text-sm space-y-1.5">
                <p className="font-medium text-fg">SentinelX summary</p>
                <p className="text-fg-secondary leading-relaxed">
                  {customer._notes && (
                    <>
                      <span className="text-fg">{customer._notes}.</span>{" "}
                    </>
                  )}
                  {alerts.length > 0 && topRule && (
                    <>
                      Customer has accumulated{" "}
                      <strong className="text-fg">{alerts.length} alerts</strong> across{" "}
                      <strong className="text-fg">{flaggedCount} flagged transactions</strong>
                      {topRule[1].count > 1 && (
                        <>
                          , with{" "}
                          <strong className="text-fg">
                            "{topRule[1].ruleName}"
                          </strong>{" "}
                          firing {topRule[1].count}× as the dominant pattern
                        </>
                      )}
                      .{" "}
                    </>
                  )}
                  {customer.currentRiskBand === "critical" && (
                    <>The customer is in the <strong className="text-risk-critical">critical</strong> risk band — every new transaction requires manual review.</>
                  )}
                  {customer.currentRiskBand === "high" && (
                    <>The customer is in the <strong className="text-risk-high">high</strong> risk band — enhanced due diligence applies.</>
                  )}
                </p>
                <Link
                  href={`/sentinel?customer=${customer.id}`}
                  className="inline-flex items-center gap-1 text-xs text-brand-600 dark:text-brand-500 hover:underline"
                >
                  Ask SentinelX about this customer
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Recent transactions + Recent alerts (2 of 3 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recent transactions */}
          <Card className="bg-surface border-border-subtle">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-h3">Recent transactions</CardTitle>
                <CardDescription>5 most recent of {transactions.length}</CardDescription>
              </div>
              <Link href={`/transactions?customerId=${customer.id}`}>
                <Button variant="outline" size="sm">View all</Button>
              </Link>
            </CardHeader>
            <CardContent>
              {recentTransactions.length === 0 ? (
                <p className="text-sm text-fg-muted py-6 text-center">No transactions on record.</p>
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {recentTransactions.map((tx) => (
                    <li key={tx.id}>
                      <Link
                        href={`/transactions/${tx.id}`}
                        className="grid grid-cols-[1fr_auto_auto] items-center gap-3 py-2.5 -mx-2 px-2 rounded-md hover:bg-subtle/50 transition-colors group"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-fg-secondary group-hover:text-brand-600 dark:group-hover:text-brand-500">
                              {tx.id}
                            </span>
                            <TxStatusPill status={tx.status} />
                          </div>
                          <p className="text-xs text-fg-muted mt-0.5 truncate">
                            {tx.counterpartyName ?? "—"} · {tx.channel.toUpperCase()}
                          </p>
                        </div>
                        <span className="text-sm font-medium text-fg tabular text-right">
                          {formatMoney(tx.amount, { compact: true })}
                        </span>
                        <span className="text-xs text-fg-muted tabular w-20 text-right">
                          {formatRelativeTime(tx.occurredAt)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Recent alerts */}
          <Card className="bg-surface border-border-subtle">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-h3">Alerts</CardTitle>
                <CardDescription>
                  {alerts.length} total · {openAlerts} open
                </CardDescription>
              </div>
              {alerts.length > 0 && (
                <Link href={`/alerts?customerId=${customer.id}`}>
                  <Button variant="outline" size="sm">View all</Button>
                </Link>
              )}
            </CardHeader>
            <CardContent>
              {recentAlerts.length === 0 ? (
                <p className="text-sm text-fg-muted py-6 text-center">No alerts have fired for this customer.</p>
              ) : (
                <ul className="space-y-2">
                  {recentAlerts.map((alert) => (
                    <li key={alert.id}>
                      <Link
                        href={`/alerts/${alert.id}`}
                        className="block p-3 rounded-lg border border-border-subtle hover:border-brand-500/40 hover:bg-subtle/30 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-3 mb-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <SeverityBadge severity={alert.severity} variant="dot" />
                            <code className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-overlay text-fg-muted shrink-0">
                              {alert.ruleId}
                            </code>
                          </div>
                          <AlertStatusPill status={alert.status} />
                        </div>
                        <p className="text-sm text-fg font-medium leading-snug mt-1">
                          {alert.ruleName}
                        </p>
                        <p className="text-xs text-fg-muted mt-1">
                          {formatRelativeTime(alert.createdAt)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right rail: Cases + Quick navigate */}
        <div className="space-y-6">
          {/* Cases */}
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3 flex items-center gap-2">
                <Briefcase className="h-4 w-4" />
                Cases
              </CardTitle>
              <CardDescription>
                {cases.length === 0
                  ? "No investigation cases"
                  : `${cases.length} ${cases.length === 1 ? "case" : "cases"} on file`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {cases.length === 0 ? (
                <p className="text-xs text-fg-muted py-2">
                  No alerts have been bundled into a case for this customer yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {cases.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/cases/${c.id}`}
                        className="block p-2.5 rounded-lg border border-border-subtle hover:border-brand-500/40 hover:bg-subtle/30 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                          <code className="font-mono text-[11px] text-fg">{c.caseNumber}</code>
                          <CasePriorityPill priority={c.priority} />
                        </div>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <CaseStatePill state={c.state} />
                          <span className="text-[11px] text-fg-muted tabular">
                            {c.alertIds.length} alerts
                          </span>
                        </div>
                        {c.sarFiled && (
                          <p className="text-[11px] text-risk-critical mt-1.5 font-medium">
                            SAR filed
                          </p>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Cross-feature jumps */}
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">Investigate</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link href={`/kyc/${customer.id}`}>
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Shield className="h-3.5 w-3.5 mr-2" />
                  Open KYC profile
                </Button>
              </Link>
              <Link href={`/network?root=${customer.id}`}>
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Network className="h-3.5 w-3.5 mr-2" />
                  View network graph
                </Button>
              </Link>
              <Link href={`/sentinel?customer=${customer.id}`}>
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Sparkles className="h-3.5 w-3.5 mr-2" />
                  Ask SentinelX
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}

// ----------------------------- Sub-components ----------------------------- //

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  sub: string;
  icon: typeof ScrollText;
  tone?: "default" | "warning" | "danger";
}) {
  const accent =
    tone === "danger" ? "text-risk-critical" :
    tone === "warning" ? "text-risk-medium" :
                         "text-fg-muted";

  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className={cn("h-3.5 w-3.5", accent)} strokeWidth={1.5} />
        <span className="text-xs text-fg-muted">{label}</span>
      </div>
      <p className="text-h2 font-semibold text-fg tabular leading-none">{value}</p>
      <p className="text-xs text-fg-muted mt-1.5 tabular">{sub}</p>
    </div>
  );
}
