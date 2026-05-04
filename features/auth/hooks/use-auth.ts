"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { authService, loginResponseToSession } from "../services/auth.service";
import { useAuthStore } from "@/stores/auth.store";
import type { LoginCredentials } from "../types";

export const authKeys = {
  me: ["auth", "me"] as const,
};

export function useMe() {
  const setSession = useAuthStore((s) => s.setSession);
  return useQuery({
    queryKey: authKeys.me,
    queryFn: async () => {
      const { user } = await authService.me();
      // Sync zustand session from server-truth
      setSession({
        user,
        accessToken: "",          // cookie holds the real token; this is just the client mirror
        expiresAt: Date.now() + 8 * 3600_000,
      });
      return user;
    },
    retry: false,
    staleTime: 5 * 60_000,
  });
}

export function useLogin() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (creds: LoginCredentials) => authService.login(creds),
    onSuccess: (data) => {
      setSession(loginResponseToSession(data));
      qc.invalidateQueries({ queryKey: authKeys.me });
      router.push("/dashboard");
    },
  });
}

export function useLogout() {
  const router = useRouter();
  const logoutLocal = useAuthStore((s) => s.logout);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => authService.logout(),
    onSuccess: () => {
      logoutLocal();
      qc.clear();
      router.push("/login");
    },
  });
}
