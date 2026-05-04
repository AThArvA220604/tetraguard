"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronsLeft } from "lucide-react";
import { Logo } from "@/components/branding/logo";
import { NAV, SETTINGS_NAV, type NavItem } from "@/config/nav";
import { hasPermission } from "@/lib/auth/rbac";
import { useAuthStore } from "@/stores/auth.store";
import { useUiStore } from "@/stores/ui.store";
import { cn } from "@/lib/utils";
import { SidebarUserMenu } from "./sidebar-user-menu";

const BADGE_TONES: Record<NonNullable<NavItem["badge"]>["tone"] & string, string> = {
  brand: "bg-brand-50 text-brand-700 dark:text-brand-500",
  success: "bg-risk-low-bg text-risk-low",
  warning: "bg-risk-medium-bg text-risk-medium",
  critical: "bg-risk-critical-bg text-risk-critical",
};

export function Sidebar() {
  const pathname = usePathname();
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const userRoles = useAuthStore((s) => s.session?.user.roles);

  // In dev/mock mode allow all items so the demo works without auth
  const isMockSession = !userRoles;

  return (
    <motion.aside
      animate={{ width: collapsed ? 68 : 248 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "fixed left-0 top-0 z-30 h-screen flex flex-col",
        "bg-sidebar border-r border-sidebar-border"
      )}
    >
      {/* Logo + collapse */}
      <div
        className={cn(
          "h-14 flex items-center border-b border-sidebar-border shrink-0",
          collapsed ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        <Link href="/dashboard" className="min-w-0">
          <Logo showWordmark={!collapsed} size="md" />
        </Link>
        {!collapsed && (
          <button
            onClick={toggleSidebar}
            className="p-1.5 rounded-md text-fg-muted hover:text-fg hover:bg-sidebar-active-bg transition-colors"
            aria-label="Collapse sidebar"
          >
            <ChevronsLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {NAV.map((section) => {
          const items = section.items.filter(
            (item) => isMockSession || !item.perm || hasPermission(userRoles, item.perm)
          );
          if (items.length === 0) return null;

          return (
            <div key={section.label} className="mb-4">
              {!collapsed && (
                <h4 className="px-3 mb-1.5 text-micro uppercase text-fg-muted">
                  {section.label}
                </h4>
              )}
              <ul className="space-y-0.5">
                {items.map((item) => (
                  <SidebarItem
                    key={item.href}
                    item={item}
                    active={isActive(pathname, item.href)}
                    collapsed={collapsed}
                  />
                ))}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div
        className={cn(
          "border-t border-sidebar-border p-2 shrink-0 space-y-1",
          collapsed && "px-1.5"
        )}
      >
        <SidebarItem
          item={SETTINGS_NAV}
          active={pathname.startsWith("/settings")}
          collapsed={collapsed}
        />
        <div className="px-1 pt-1">
          <SidebarUserMenu collapsed={collapsed} />
        </div>
      </div>

      {/* Expand button when collapsed */}
      {collapsed && (
        <button
          onClick={toggleSidebar}
          className="absolute -right-3 top-16 h-6 w-6 rounded-full border border-sidebar-border bg-sidebar text-fg-muted hover:text-fg flex items-center justify-center shadow-sm hover:shadow-md transition-all"
          aria-label="Expand sidebar"
        >
          <ChevronsLeft className="h-3 w-3 rotate-180" />
        </button>
      )}
    </motion.aside>
  );
}

function SidebarItem({
  item,
  active,
  collapsed,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
}) {
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        className={cn(
          "group relative flex items-center gap-2.5 rounded-md px-3 h-9 text-sm font-medium transition-colors",
          active
            ? "bg-sidebar-active-bg text-sidebar-fg-active"
            : "text-sidebar-fg hover:bg-sidebar-active-bg/60 hover:text-sidebar-fg-active",
          collapsed && "justify-center px-0"
        )}
        title={collapsed ? item.label : undefined}
      >
        {/* Active accent rail */}
        {active && (
          <span
            className={cn(
              "absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-brand-500",
              collapsed && "left-1"
            )}
          />
        )}
        <Icon
          className={cn("h-4 w-4 shrink-0", active ? "text-brand-500" : "")}
          strokeWidth={active ? 2.25 : 2}
        />
        {!collapsed && (
          <>
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge && (
              <span
                className={cn(
                  "px-1.5 h-5 rounded-md text-[10px] font-semibold flex items-center tabular",
                  BADGE_TONES[item.badge.tone ?? "brand"]
                )}
              >
                {item.badge.label}
              </span>
            )}
          </>
        )}
        {collapsed && item.badge?.tone === "critical" && (
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-risk-critical" />
        )}
      </Link>
    </li>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}
