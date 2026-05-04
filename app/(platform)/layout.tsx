import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getServerSession } from "@/lib/auth/session";
import { SessionBootstrap } from "@/features/auth/components/session-bootstrap";

/**
 * Authenticated platform shell. Server-side guard runs on every page in (platform).
 * - No session → redirect to /login (preserves intended destination via ?next=)
 * - Has session → bootstrap the client store with server-truth, then render shell
 */
export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  const sessionUser = {
    id: session.sub,
    email: session.email,
    fullName: session.fullName,
    roles: session.roles,
    organization: session.org,
  };

  return (
    <>
      <SessionBootstrap user={sessionUser} expiresAt={(session.exp ?? 0) * 1000} />
      <AppShell>{children}</AppShell>
    </>
  );
}
