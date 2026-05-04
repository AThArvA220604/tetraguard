import type { UserRole } from "@/types";

/**
 * Permission matrix. UI gating is UX, not security — the backend enforces these too.
 * The point is: an analyst literally cannot click "Close Case" because the button doesn't render.
 */
export const PERMISSIONS = {
  // Alerts
  "alerts.view": ["analyst", "investigator", "mlro", "admin"],
  "alerts.assign": ["investigator", "mlro", "admin"],
  "alerts.resolve": ["investigator", "mlro", "admin"],

  // Cases
  "cases.view": ["analyst", "investigator", "mlro", "compliance_officer", "admin"],
  "cases.create": ["investigator", "mlro", "admin"],
  "cases.escalate": ["investigator", "mlro", "admin"],
  "cases.close": ["mlro", "admin"],
  "cases.file_sar": ["mlro", "admin"],

  // Customers / KYC
  "kyc.view": ["analyst", "investigator", "mlro", "compliance_officer", "admin"],
  "kyc.approve": ["investigator", "mlro", "admin"],
  "kyc.reject": ["investigator", "mlro", "admin"],

  // Transactions
  "transactions.view": ["analyst", "investigator", "mlro", "admin"],
  "transactions.flag": ["investigator", "mlro", "admin"],
  "transactions.block": ["mlro", "admin"],

  // Sentinel AI
  "sentinel.chat": ["analyst", "investigator", "mlro", "admin"],
  "sentinel.explain": ["investigator", "mlro", "compliance_officer", "admin"],

  // Audit + Settings
  "audit.view": ["mlro", "compliance_officer", "admin"],
  "audit.export": ["compliance_officer", "admin"],
  "settings.manage": ["admin"],
  "users.manage": ["admin"],
} as const satisfies Record<string, readonly UserRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function hasPermission(userRoles: UserRole[] | undefined, perm: Permission): boolean {
  if (!userRoles?.length) return false;
  const allowed = PERMISSIONS[perm];
  return userRoles.some((r) => (allowed as readonly UserRole[]).includes(r));
}

export function hasAnyPermission(userRoles: UserRole[] | undefined, perms: Permission[]): boolean {
  return perms.some((p) => hasPermission(userRoles, p));
}
