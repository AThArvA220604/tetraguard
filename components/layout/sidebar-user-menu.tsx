"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut, User, Settings, ChevronUp, Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/auth.store";
import { useLogout } from "@/features/auth";
import { cn } from "@/lib/utils";

export function SidebarUserMenu({ collapsed }: { collapsed: boolean }) {
  const session = useAuthStore((s) => s.session);
  const logout = useLogout();

  // Defensive fallback for the demo — session should always be present in (platform) routes
  const user = session?.user ?? {
    fullName: "Demo Analyst",
    email: "demo@tetraguard.com",
    roles: ["analyst" as const],
  };

  const initials = user.fullName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "w-full flex items-center gap-2.5 rounded-md p-2 text-sm hover:bg-sidebar-active-bg/60 transition-colors",
            collapsed && "justify-center"
          )}
        >
          <span className="h-7 w-7 rounded-full bg-brand-500 text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {initials}
          </span>
          {!collapsed && (
            <>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-sm font-medium text-fg truncate">{user.fullName}</p>
                <p className="text-xs text-fg-muted truncate capitalize">
                  {user.roles[0]?.replace("_", " ")}
                </p>
              </div>
              <ChevronUp className="h-4 w-4 text-fg-muted shrink-0" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="w-56">
        <DropdownMenuLabel>
          <div className="flex flex-col">
            <span className="text-sm font-medium">{user.fullName}</span>
            <span className="text-xs text-fg-muted font-normal">{user.email}</span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <User className="h-4 w-4 mr-2" />
          Profile
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Settings className="h-4 w-4 mr-2" />
          Preferences
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
          className="text-risk-critical focus:text-risk-critical"
        >
          {logout.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <LogOut className="h-4 w-4 mr-2" />
          )}
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
