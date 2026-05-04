import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Session, User, UserRole } from "@/types";

interface AuthState {
  session: Session | null;
  status: "idle" | "authenticated" | "unauthenticated";
  setSession: (session: Session | null) => void;
  logout: () => void;
  hasRole: (role: UserRole) => boolean;
  user: () => User | null;
}

const ACCESS_KEY = "tg_access_token";

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      session: null,
      status: "idle",
      setSession: (session) => {
        if (typeof window !== "undefined") {
          if (session) window.localStorage.setItem(ACCESS_KEY, session.accessToken);
          else window.localStorage.removeItem(ACCESS_KEY);
        }
        set({
          session,
          status: session ? "authenticated" : "unauthenticated",
        });
      },
      logout: () => {
        if (typeof window !== "undefined") window.localStorage.removeItem(ACCESS_KEY);
        set({ session: null, status: "unauthenticated" });
      },
      hasRole: (role) => Boolean(get().session?.user.roles.includes(role)),
      user: () => get().session?.user ?? null,
    }),
    {
      name: "tg_auth",
      partialize: (s) => ({ session: s.session }),
    }
  )
);
