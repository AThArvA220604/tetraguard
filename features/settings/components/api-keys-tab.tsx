"use client";

import { Plus, Key, Copy, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Can } from "@/components/auth/can";
import { formatDate, formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ApiKey } from "../types";

const KEYS: ApiKey[] = [
  {
    id: "key_01",
    name: "Production webhook receiver",
    prefix: "tg_live_",
    scopes: ["alerts:write", "transactions:read"],
    createdAt: "2026-02-14T09:24:00.000Z",
    createdBy: "Atharva Patel",
    lastUsedAt: new Date(Date.now() - 8 * 60_000).toISOString(),
  },
  {
    id: "key_02",
    name: "Data warehouse sync",
    prefix: "tg_live_",
    scopes: ["transactions:read", "audit:read", "kyc:read"],
    createdAt: "2026-01-08T11:02:00.000Z",
    createdBy: "Atharva Patel",
    lastUsedAt: new Date(Date.now() - 25 * 60_000).toISOString(),
  },
  {
    id: "key_03",
    name: "Compliance reporting (read-only)",
    prefix: "tg_live_",
    scopes: ["alerts:read", "cases:read", "audit:read"],
    createdAt: "2025-11-22T15:48:00.000Z",
    createdBy: "Sarah Chen",
    lastUsedAt: new Date(Date.now() - 6 * 86_400_000).toISOString(),
  },
];

const SCOPE_TONE: Record<string, string> = {
  read: "bg-subtle text-fg-secondary",
  write: "bg-brand-50 text-brand-700 dark:text-brand-500",
  admin: "bg-risk-critical-bg text-risk-critical",
};

function scopeTone(scope: string) {
  if (scope.endsWith(":admin")) return SCOPE_TONE.admin;
  if (scope.endsWith(":write")) return SCOPE_TONE.write;
  return SCOPE_TONE.read;
}

export function ApiKeysTab() {
  return (
    <div className="space-y-4">
      <Card className="bg-surface border-border-subtle">
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
          <div>
            <CardTitle className="text-h3 flex items-center gap-2">
              <Key className="h-4 w-4 text-fg-muted" />
              API keys
            </CardTitle>
            <CardDescription>
              Long-lived credentials for backend integrations. Rotate every 90 days.
            </CardDescription>
          </div>
          <Can perm="settings.manage">
            <Button size="sm" className="bg-brand-500 hover:bg-brand-600 text-white">
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              New key
            </Button>
          </Can>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {KEYS.map((k) => (
              <li
                key={k.id}
                className="rounded-lg border border-border-subtle p-3 hover:border-border transition-colors"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <p className="text-sm font-medium text-fg">{k.name}</p>
                      <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-subtle text-fg-secondary">
                        {k.prefix}····{k.id.slice(-4)}
                      </code>
                      <button
                        className="text-fg-muted hover:text-fg p-0.5"
                        aria-label="Copy"
                        title="Copy key"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {k.scopes.map((s) => (
                        <span
                          key={s}
                          className={cn(
                            "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium font-mono",
                            scopeTone(s)
                          )}
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-fg-muted mt-2">
                      Created {formatDate(k.createdAt)} by {k.createdBy}
                      {k.lastUsedAt && (
                        <>
                          {" · "}
                          Last used {formatRelativeTime(k.lastUsedAt)}
                        </>
                      )}
                    </p>
                  </div>
                  <Can perm="settings.manage">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-risk-critical hover:text-risk-critical hover:bg-risk-critical-bg"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                      Revoke
                    </Button>
                  </Can>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 rounded-md border border-risk-medium/20 bg-risk-medium-bg/40 p-3 text-xs text-fg-secondary">
            <p>
              <span className="font-medium text-fg">Security best practice.</span> API keys are
              shown in full only once at creation. Store them in your secret manager — never in
              code. Rotation reminders fire 14 days before the 90-day mark.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
