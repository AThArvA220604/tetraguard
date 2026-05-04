"use client";

import { Plus, MoreHorizontal } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Can } from "@/components/auth/can";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { OrgMember } from "../types";

const MEMBERS: OrgMember[] = [
  { id: "u_admin", fullName: "Atharva Patel", email: "admin@tetraguard.com", roles: ["admin"], status: "active", lastActiveAt: new Date(Date.now() - 6 * 60_000).toISOString() },
  { id: "u_mlro", fullName: "Sarah Chen", email: "mlro@tetraguard.com", roles: ["mlro"], status: "active", lastActiveAt: new Date(Date.now() - 35 * 60_000).toISOString() },
  { id: "u_investigator", fullName: "Priya Sharma", email: "investigator@tetraguard.com", roles: ["investigator"], status: "active", lastActiveAt: new Date(Date.now() - 4 * 3600_000).toISOString() },
  { id: "u_analyst", fullName: "James Okafor", email: "analyst@tetraguard.com", roles: ["analyst"], status: "active", lastActiveAt: new Date(Date.now() - 18 * 3600_000).toISOString() },
  { id: "u_invited", fullName: "Mei Tanaka", email: "mei.tanaka@tetraguard.com", roles: ["analyst"], status: "invited" },
  { id: "u_compliance", fullName: "Diego Alvarez", email: "compliance@tetraguard.com", roles: ["compliance_officer"], status: "active", lastActiveAt: new Date(Date.now() - 2 * 86_400_000).toISOString() },
];

const ROLE_TONES: Record<string, string> = {
  admin: "bg-risk-critical-bg text-risk-critical border-risk-critical/30",
  mlro: "bg-brand-50 text-brand-700 dark:text-brand-500 border-brand-500/30",
  investigator: "bg-status-info/10 text-status-info border-status-info/20",
  compliance_officer: "bg-risk-medium-bg text-risk-medium border-risk-medium/20",
  analyst: "bg-subtle text-fg-secondary border-border-subtle",
};

const STATUS_TONES: Record<OrgMember["status"], string> = {
  active: "text-risk-low",
  invited: "text-status-info",
  suspended: "text-risk-critical",
};

export function MembersTab() {
  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-h3">Team members</CardTitle>
          <CardDescription>Manage who has access and what they can do</CardDescription>
        </div>
        <Can perm="users.manage">
          <Button size="sm" className="bg-brand-500 hover:bg-brand-600 text-white">
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Invite member
          </Button>
        </Can>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border border-border-subtle overflow-hidden">
          <div className="grid grid-cols-[1fr_140px_100px_120px_40px] gap-3 px-3 py-2 border-b border-border-subtle bg-subtle/40 text-xs font-medium text-fg-muted uppercase tracking-wide">
            <div>Member</div>
            <div>Role</div>
            <div>Status</div>
            <div className="text-right">Last active</div>
            <div></div>
          </div>
          <ol className="divide-y divide-border-subtle">
            {MEMBERS.map((m) => (
              <li
                key={m.id}
                className="grid grid-cols-[1fr_140px_100px_120px_40px] gap-3 px-3 py-2.5 items-center hover:bg-subtle/30 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="h-7 w-7 rounded-full bg-brand-500 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    {m.fullName.split(" ").map((p) => p[0]).join("").slice(0, 2)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-fg truncate">{m.fullName}</p>
                    <p className="text-xs text-fg-muted truncate">{m.email}</p>
                  </div>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center w-fit px-2 py-0.5 rounded-md text-[11px] font-medium border capitalize",
                    ROLE_TONES[m.roles[0]] ?? ROLE_TONES.analyst
                  )}
                >
                  {m.roles[0].replace("_", " ")}
                </span>
                <span className={cn("text-xs font-medium capitalize", STATUS_TONES[m.status])}>
                  ● {m.status}
                </span>
                <span className="text-xs text-fg-muted text-right tabular">
                  {m.lastActiveAt ? formatRelativeTime(m.lastActiveAt) : "—"}
                </span>
                <Can perm="users.manage">
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </Can>
              </li>
            ))}
          </ol>
        </div>

        <p className="text-xs text-fg-muted mt-3">
          Role changes are recorded in the audit log and take effect on the user's next login.
        </p>
      </CardContent>
    </Card>
  );
}
