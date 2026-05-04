"use client";

import { Building2, Shield } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth.store";

const REGULATORS = ["FinCEN", "FCA", "MAS", "RBI", "BaFin", "AUSTRAC"];

export function OrgSettingsTab() {
  const session = useAuthStore((s) => s.session);
  const orgName = session?.user.organization ?? "Tetraguard Demo";

  return (
    <div className="space-y-4">
      <Card className="bg-surface border-border-subtle">
        <CardHeader>
          <CardTitle className="text-h3 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-fg-muted" />
            Organization
          </CardTitle>
          <CardDescription>
            Workspace identity used in audit logs, exports, and SAR filings.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Legal name" defaultValue={orgName} />
            <Field label="Primary domain" defaultValue="tetraguard.com" />
            <Field label="Region" defaultValue="EU-WEST-1" />
            <Field label="Industry" defaultValue="Financial services" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Plan</Label>
            <div className="flex items-center justify-between rounded-md border border-border-subtle bg-subtle/40 p-3">
              <div>
                <p className="text-sm font-medium text-fg">Enterprise</p>
                <p className="text-xs text-fg-muted">
                  Unlimited users · SSO · Dedicated success manager · Custom DPA
                </p>
              </div>
              <Button variant="outline" size="sm" disabled>
                Manage billing
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Primary regulators</Label>
            <div className="flex flex-wrap gap-1.5">
              {REGULATORS.map((r, i) => (
                <span
                  key={r}
                  className={
                    "inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border " +
                    (i < 3
                      ? "bg-brand-50 dark:bg-brand-50/30 text-brand-700 dark:text-brand-500 border-brand-500/30"
                      : "bg-surface border-border-subtle text-fg-secondary")
                  }
                >
                  {r}
                </span>
              ))}
            </div>
            <p className="text-xs text-fg-muted">
              Regulators we report to. Drives default risk thresholds and report templates.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-surface border-border-subtle">
        <CardHeader>
          <CardTitle className="text-h3 flex items-center gap-2">
            <Shield className="h-4 w-4 text-fg-muted" />
            Compliance certifications
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "SOC 2 Type II", expires: "Q4 2026" },
              { label: "ISO 27001", expires: "Q2 2027" },
              { label: "GDPR", expires: "—" },
              { label: "DPDP (India)", expires: "—" },
            ].map((c) => (
              <div
                key={c.label}
                className="rounded-md border border-border-subtle bg-subtle/40 p-3"
              >
                <p className="text-sm font-medium text-fg">{c.label}</p>
                <p className="text-[11px] text-fg-muted mt-0.5">Renews {c.expires}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, defaultValue }: { label: string; defaultValue: string }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">{label}</Label>
      <Input defaultValue={defaultValue} className="bg-surface border-border-subtle" />
    </div>
  );
}
