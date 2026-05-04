"use client";

import {
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Eye,
  Download,
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Can } from "@/components/auth/can";
import { useVerifyDocument } from "../hooks/use-kyc";
import { formatDate, formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DocumentKind, DocumentStatus, KycDocument } from "../types";

const KIND_LABEL: Record<DocumentKind, string> = {
  passport: "Passport",
  national_id: "National ID",
  drivers_license: "Driver's license",
  proof_of_address: "Proof of address",
  incorporation_cert: "Incorporation certificate",
  beneficial_ownership: "Beneficial ownership",
  tax_filing: "Tax filing",
  bank_statement: "Bank statement",
};

const STATUS_CONFIG: Record<DocumentStatus, { icon: typeof Clock; tone: string; label: string }> = {
  pending: { icon: Clock, tone: "text-fg-muted bg-subtle", label: "Pending" },
  verified: { icon: CheckCircle2, tone: "text-risk-low bg-risk-low-bg", label: "Verified" },
  rejected: { icon: XCircle, tone: "text-risk-critical bg-risk-critical-bg", label: "Rejected" },
  expired: { icon: AlertTriangle, tone: "text-risk-medium bg-risk-medium-bg", label: "Expired" },
};

export function KycDocumentRow({
  document,
  customerId,
  index = 0,
}: {
  document: KycDocument;
  customerId: string;
  index?: number;
}) {
  const verify = useVerifyDocument();
  const config = STATUS_CONFIG[document.status];
  const StatusIcon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: index * 0.04 }}
      className="flex items-start gap-3 p-3 rounded-lg border border-border-subtle bg-surface hover:border-border transition-colors"
    >
      {/* File icon */}
      <div className="h-9 w-9 rounded-md bg-subtle flex items-center justify-center text-fg-secondary shrink-0">
        <FileText className="h-4 w-4" strokeWidth={1.75} />
      </div>

      {/* Body */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-medium text-fg truncate">{KIND_LABEL[document.kind]}</p>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
              config.tone
            )}
          >
            <StatusIcon className="h-2.5 w-2.5" strokeWidth={2.5} />
            {config.label}
          </span>
        </div>
        <p className="text-xs text-fg-muted truncate mt-0.5">
          <span className="font-mono">{document.filename}</span>
          {document.pageCount ? ` · ${document.pageCount} pages` : ""}
          {" · uploaded "}
          {formatRelativeTime(document.uploadedAt)}
        </p>

        {document.status === "verified" && document.verifiedBy && (
          <p className="text-xs text-fg-muted mt-1">
            Verified by{" "}
            <span className="text-fg-secondary">{document.verifiedBy.name}</span> on{" "}
            {formatDate(document.verifiedAt!)}
          </p>
        )}
        {document.status === "rejected" && document.rejectionReason && (
          <p className="text-xs text-risk-critical mt-1.5 leading-relaxed">
            {document.rejectionReason}
          </p>
        )}
        {document.status === "expired" && document.expiresAt && (
          <p className="text-xs text-risk-medium mt-1">
            Expired on {formatDate(document.expiresAt)}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 shrink-0">
        <Button variant="ghost" size="sm" className="h-7 px-2 text-fg-muted hover:text-fg">
          <Eye className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-fg-muted hover:text-fg">
          <Download className="h-3.5 w-3.5" />
        </Button>
        {document.status === "pending" && (
          <Can perm="kyc.approve">
            <Button
              size="sm"
              variant="outline"
              className="h-7 ml-1 text-risk-low border-risk-low/30 hover:bg-risk-low-bg hover:text-risk-low"
              onClick={() =>
                verify.mutate({ customerId, documentId: document.id })
              }
              disabled={verify.isPending}
            >
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Verify
            </Button>
          </Can>
        )}
      </div>
    </motion.div>
  );
}
