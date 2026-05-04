"use client";

import { Check } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PERMISSIONS, type Permission } from "@/lib/auth/rbac";
import type { UserRole } from "@/types";
import { cn } from "@/lib/utils";

const ROLES: UserRole[] = ["analyst", "investigator", "mlro", "compliance_officer", "admin"];

const ROLE_LABELS: Record<UserRole, string> = {
  analyst: "Analyst",
  investigator: "Investigator",
  mlro: "MLRO",
  compliance_officer: "Compliance Officer",
  admin: "Admin",
};

// Group permissions by domain prefix for readability
function groupPerms(): Record<string, Permission[]> {
  const groups: Record<string, Permission[]> = {};
  for (const p of Object.keys(PERMISSIONS) as Permission[]) {
    const [domain] = p.split(".");
    groups[domain] ??= [];
    groups[domain].push(p);
  }
  return groups;
}

export function RolesTab() {
  const groups = groupPerms();
  const groupOrder = ["alerts", "cases", "kyc", "transactions", "sentinel", "audit", "settings", "users"];

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader>
        <CardTitle className="text-h3">Roles & permissions</CardTitle>
        <CardDescription>
          What each role can do. Changes here would update the RBAC matrix in{" "}
          <code className="font-mono text-xs">lib/auth/rbac.ts</code> in a production deployment.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-sm border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="text-left text-xs font-medium text-fg-muted uppercase tracking-wide pb-2 sticky left-0 bg-surface">
                Permission
              </th>
              {ROLES.map((r) => (
                <th
                  key={r}
                  className="text-center text-xs font-medium text-fg-muted uppercase tracking-wide pb-2 px-2 min-w-[100px]"
                >
                  {ROLE_LABELS[r]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groupOrder.map((domain) => {
              const perms = groups[domain] ?? [];
              if (perms.length === 0) return null;
              return (
                <>
                  <tr key={`${domain}-head`}>
                    <td
                      colSpan={ROLES.length + 1}
                      className="pt-4 pb-1 text-[11px] uppercase tracking-wider font-semibold text-fg-secondary"
                    >
                      {domain}
                    </td>
                  </tr>
                  {perms.map((perm) => {
                    const allowedRoles = PERMISSIONS[perm];
                    return (
                      <tr key={perm} className="border-t border-border-subtle">
                        <td className="py-2 pr-4 sticky left-0 bg-surface">
                          <code className="font-mono text-xs text-fg">{perm}</code>
                        </td>
                        {ROLES.map((r) => {
                          const has = (allowedRoles as readonly UserRole[]).includes(r);
                          return (
                            <td key={r} className="py-2 text-center">
                              {has ? (
                                <span
                                  className={cn(
                                    "inline-flex items-center justify-center h-5 w-5 rounded-full",
                                    "bg-risk-low-bg text-risk-low"
                                  )}
                                >
                                  <Check className="h-3 w-3" strokeWidth={3} />
                                </span>
                              ) : (
                                <span className="text-fg-muted/40">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </>
              );
            })}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
