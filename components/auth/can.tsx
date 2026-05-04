"use client";

import type { ReactNode } from "react";
import { useAuthStore } from "@/stores/auth.store";
import { hasPermission, type Permission } from "@/lib/auth/rbac";

interface CanProps {
  perm: Permission | Permission[];
  children: ReactNode;
  fallback?: ReactNode;
  /** When true, requires ALL listed perms (default: any) */
  all?: boolean;
}

export function Can({ perm, children, fallback = null, all = false }: CanProps) {
  const roles = useAuthStore((s) => s.session?.user.roles);
  const perms = Array.isArray(perm) ? perm : [perm];
  const allowed = all
    ? perms.every((p) => hasPermission(roles, p))
    : perms.some((p) => hasPermission(roles, p));

  return <>{allowed ? children : fallback}</>;
}
