"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/stores/auth.store";
import type { User } from "@/types";

/**
 * Reads the server-side session (passed as props) and writes it to the
 * Zustand auth store on mount. This means RBAC checks like <Can perm="..." />
 * work immediately on first render — without a flash of "no permission".
 *
 * The server cookie is the source of truth; this is just the client mirror.
 */
export function SessionBootstrap({ user, expiresAt }: { user: User; expiresAt: number }) {
  const setSession = useAuthStore((s) => s.setSession);

  useEffect(() => {
    setSession({ user, accessToken: "", expiresAt });
  }, [user, expiresAt, setSession]);

  return null;
}
