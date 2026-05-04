import { ApiError } from "@/lib/api/errors";
import type { Session, User } from "@/types";
import type { LoginCredentials, LoginResponse } from "../types";

/**
 * Auth bypasses the axios client because we use Next.js API routes locally
 * (rather than the external API base URL). It also avoids the auth-refresh
 * recursion that would happen on a 401 from the login endpoint itself.
 */
async function jsonFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    credentials: "include",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError({
      status: res.status,
      code: body.code ?? "UNKNOWN",
      message: body.message ?? "Request failed",
    });
  }
  return res.json();
}

export const authService = {
  login(credentials: LoginCredentials): Promise<LoginResponse> {
    return jsonFetch<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
  },

  logout(): Promise<{ ok: true }> {
    return jsonFetch<{ ok: true }>("/api/auth/logout", { method: "POST" });
  },

  me(): Promise<{ user: User }> {
    return jsonFetch<{ user: User }>("/api/auth/me");
  },
};

export function loginResponseToSession(r: LoginResponse): Session {
  return { user: r.user, accessToken: r.accessToken, expiresAt: r.expiresAt };
}
