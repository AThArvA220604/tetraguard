"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Bell, ChevronRight, Search } from "lucide-react";
import { motion } from "framer-motion";
import { Kbd } from "@/components/ui/kbd";
import { ThemeToggle } from "./theme-toggle";
import { LiveStatusIndicator } from "./live-status-indicator";
import { useUiStore } from "@/stores/ui.store";
import { NAV } from "@/config/nav";
import { cn } from "@/lib/utils";

export function Topbar() {
  const pathname = usePathname();
  const setCommandPalette = useUiStore((s) => s.setCommandPalette);
  const crumbs = buildCrumbs(pathname);

  return (
    <header className="sticky top-0 z-20 h-14 flex items-center gap-3 px-4 lg:px-6 border-b border-border-subtle bg-canvas/80 backdrop-blur-md">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-sm min-w-0">
        {crumbs.map((c, idx) => (
          <div key={c.href} className="flex items-center gap-1.5 min-w-0">
            {idx > 0 && (
              <ChevronRight className="h-3.5 w-3.5 text-fg-muted shrink-0" strokeWidth={2} />
            )}
            {idx === crumbs.length - 1 ? (
              <span className="text-fg font-medium truncate">{c.label}</span>
            ) : (
              <Link href={c.href} className="text-fg-muted hover:text-fg transition-colors truncate">
                {c.label}
              </Link>
            )}
          </div>
        ))}
      </nav>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Command palette trigger */}
      <button
        onClick={() => setCommandPalette(true)}
        className={cn(
          "hidden md:flex items-center gap-2 h-9 w-72 px-3 rounded-md text-sm",
          "bg-subtle hover:bg-muted border border-border-subtle text-fg-muted",
          "transition-colors"
        )}
      >
        <Search className="h-3.5 w-3.5" />
        <span>Search or jump to…</span>
        <span className="ml-auto flex items-center gap-1">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      {/* Notifications */}
      <button
        className="relative h-9 w-9 rounded-md flex items-center justify-center text-fg-secondary hover:text-fg hover:bg-subtle transition-colors"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.6, type: "spring", stiffness: 400 }}
          className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-risk-critical ring-2 ring-canvas"
        />
      </button>

      <LiveStatusIndicator />
      <ThemeToggle />
    </header>
  );
}

interface Crumb {
  label: string;
  href: string;
}

function buildCrumbs(pathname: string): Crumb[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return [{ label: "Dashboard", href: "/dashboard" }];
  }

  // Map known top-level routes to nav labels
  const labelMap: Record<string, string> = {};
  for (const section of NAV) {
    for (const item of section.items) {
      labelMap[item.href.replace(/^\//, "")] = item.label;
    }
  }
  labelMap["settings"] = "Settings";

  const crumbs: Crumb[] = [];
  let acc = "";
  for (const seg of segments) {
    acc += `/${seg}`;
    crumbs.push({
      label:
        labelMap[seg] ??
        seg
          .replace(/[-_]/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase()),
      href: acc,
    });
  }
  return crumbs;
}
