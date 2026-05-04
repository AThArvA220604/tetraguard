"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Building2,
  User,
  CheckCircle2,
  XCircle,
  FileQuestion,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/states/skeleton";
import { ErrorState } from "@/components/states/error-state";
import { Can } from "@/components/auth/can";
import {
  useKycCustomer,
  useApproveKyc,
  useRejectKyc,
  useRequestMoreDocs,
} from "../hooks/use-kyc";
import { KycStatusPill } from "./kyc-status-pill";
import { RiskBandBadge } from "./risk-band-badge";
import { KycDocumentRow } from "./kyc-document-row";
import { formatDate } from "@/lib/format";

export function KycCustomerDetail({ id }: { id: string }) {
  const { data: c, isLoading, isError, refetch } = useKycCustomer(id);
  const approve = useApproveKyc();
  const reject = useRejectKyc();
  const requestMore = useRequestMoreDocs();
  const [rejectReason, setRejectReason] = useState("");

  if (isLoading) return <KycDetailSkeleton />;
  if (isError || !c) return <ErrorState onRetry={() => refetch()} />;

  const verifiedCount = c.documents.filter((d) => d.status === "verified").length;
  const pendingCount = c.documents.filter((d) => d.status === "pending").length;
  const rejectedCount = c.documents.filter((d) => d.status === "rejected").length;
  const allVerified = verifiedCount === c.documents.length && c.documents.length > 0;
  const decisionLocked = c.kycStatus === "approved" || c.kycStatus === "rejected";

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <Link
        href="/kyc"
        className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to KYC queue
      </Link>

      {/* Hero header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <div
            className={
              "h-14 w-14 rounded-lg flex items-center justify-center shrink-0 " +
              (c.type === "business"
                ? "bg-brand-50 text-brand-700 dark:text-brand-500"
                : "bg-subtle text-fg-secondary")
            }
          >
            {c.type === "business" ? (
              <Building2 className="h-6 w-6" strokeWidth={1.75} />
            ) : (
              <User className="h-6 w-6" strokeWidth={1.75} />
            )}
          </div>
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-h1 text-fg truncate">{c.legalName}</h1>
              <KycStatusPill status={c.kycStatus} />
              <RiskBandBadge band={c.currentRiskBand} score={c.currentRiskScore} />
            </div>
            <div className="flex items-center gap-3 text-sm text-fg-secondary flex-wrap">
              <span className="font-mono text-xs">{c.id}</span>
              <span className="text-fg-muted">·</span>
              <span className="capitalize">{c.type}</span>
              <span className="text-fg-muted">·</span>
              <span>{c.countryCode}</span>
              <span className="text-fg-muted">·</span>
              <span>In queue {c.daysInQueue} days</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!decisionLocked && (
            <>
              <Can perm="kyc.reject">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    reject.mutate({
                      customerId: c.id,
                      reason: rejectReason || "Did not meet KYC requirements.",
                    })
                  }
                  disabled={reject.isPending}
                  className="text-risk-critical hover:text-risk-critical hover:bg-risk-critical-bg"
                >
                  <XCircle className="h-3.5 w-3.5 mr-1.5" />
                  Reject
                </Button>
              </Can>
              <Can perm="kyc.approve">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    requestMore.mutate({
                      customerId: c.id,
                      requestedDocs: ["proof_of_address"],
                    })
                  }
                  disabled={requestMore.isPending}
                >
                  <FileQuestion className="h-3.5 w-3.5 mr-1.5" />
                  Request more docs
                </Button>
                <Button
                  size="sm"
                  className="bg-brand-500 hover:bg-brand-600 text-white"
                  onClick={() => approve.mutate({ customerId: c.id })}
                  disabled={approve.isPending || !allVerified}
                  title={!allVerified ? "All documents must be verified before approval" : undefined}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                  Approve
                </Button>
              </Can>
            </>
          )}
        </div>
      </div>

      {/* Compliance banners */}
      {(c.pepStatus || c.sanctionsHit) && (
        <div className="space-y-2">
          {c.sanctionsHit && (
            <ComplianceBanner
              tone="critical"
              icon={AlertTriangle}
              title="Sanctions list match detected"
              description="This customer matched against an active sanctions list. Manual review by an MLRO is required before any approval."
            />
          )}
          {c.pepStatus && (
            <ComplianceBanner
              tone="warning"
              icon={AlertTriangle}
              title="Politically Exposed Person (PEP)"
              description="Enhanced due diligence required. Verify source of funds and ongoing monitoring obligations."
            />
          )}
        </div>
      )}

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Documents */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="bg-surface border-border-subtle">
            <CardHeader className="flex flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle className="text-h3">Document checklist</CardTitle>
                <p className="text-sm text-fg-secondary mt-1">
                  <span className="text-risk-low font-medium tabular">{verifiedCount} verified</span>
                  {pendingCount > 0 && (
                    <>
                      {" · "}
                      <span className="text-status-info font-medium tabular">{pendingCount} pending</span>
                    </>
                  )}
                  {rejectedCount > 0 && (
                    <>
                      {" · "}
                      <span className="text-risk-critical font-medium tabular">{rejectedCount} rejected</span>
                    </>
                  )}
                </p>
              </div>
              <CompletionBar verified={verifiedCount} total={c.documents.length} />
            </CardHeader>
            <CardContent className="space-y-2">
              {c.documents.map((doc, idx) => (
                <KycDocumentRow key={doc.id} document={doc} customerId={c.id} index={idx} />
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right rail */}
        <div className="space-y-4">
          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">Identity</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <Row label="Type" value={<span className="capitalize">{c.type}</span>} />
                <Row label="Legal name" value={c.legalName} />
                <Row label="External ID" value={<span className="font-mono text-xs">{c.externalId}</span>} />
                <Row label="Country" value={c.countryCode} />
                {c.dateOfBirth && <Row label="Date of birth" value={formatDate(c.dateOfBirth)} />}
                {c.incorporationDate && <Row label="Incorporated" value={formatDate(c.incorporationDate)} />}
                <Row label="Created" value={formatDate(c.createdAt)} />
              </dl>
            </CardContent>
          </Card>

          <Card className="bg-surface border-border-subtle">
            <CardHeader>
              <CardTitle className="text-h3">Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <Row
                  label="Open alerts"
                  value={
                    c.openAlertCount > 0 ? (
                      <span className="text-risk-medium font-medium tabular">{c.openAlertCount}</span>
                    ) : (
                      <span className="text-fg-muted">0</span>
                    )
                  }
                />
                <Row
                  label="Total transactions"
                  value={<span className="tabular">{c.totalTransactions.toLocaleString()}</span>}
                />
                <Row
                  label="Risk score"
                  value={<span className="tabular">{c.currentRiskScore} / 100</span>}
                />
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}

function CompletionBar({ verified, total }: { verified: number; total: number }) {
  const pct = total > 0 ? (verified / total) * 100 : 0;
  return (
    <div className="flex flex-col items-end gap-1 shrink-0">
      <span className="text-xs text-fg-muted tabular">
        {verified}/{total}
      </span>
      <div className="w-20 h-1.5 rounded-full bg-subtle overflow-hidden">
        <div className="h-full bg-risk-low transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function ComplianceBanner({
  tone, icon: Icon, title, description,
}: {
  tone: "critical" | "warning";
  icon: typeof AlertTriangle;
  title: string;
  description: string;
}) {
  const styles = {
    critical: "border-risk-critical/30 bg-risk-critical-bg",
    warning: "border-risk-medium/30 bg-risk-medium-bg",
  }[tone];
  const iconColor = tone === "critical" ? "text-risk-critical" : "text-risk-medium";
  return (
    <div className={"rounded-lg border p-3 flex items-start gap-3 " + styles}>
      <Icon className={"h-4 w-4 mt-0.5 shrink-0 " + iconColor} strokeWidth={2} />
      <div className="space-y-0.5 min-w-0">
        <p className="text-sm font-medium text-fg">{title}</p>
        <p className="text-xs text-fg-secondary">{description}</p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="text-fg text-right">{value}</dd>
    </div>
  );
}

function KycDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-16 w-full" />
      <div className="grid grid-cols-3 gap-4">
        <Skeleton className="h-96 col-span-2" />
        <Skeleton className="h-96" />
      </div>
    </div>
  );
}
