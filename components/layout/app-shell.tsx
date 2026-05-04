"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { CommandPalette } from "./command-palette";
import { useUiStore } from "@/stores/ui.store";
import { useRealtimeUpdates } from "@/hooks/use-realtime-updates";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: ReactNode }) {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  // Subscribe to platform-wide real-time updates. One subscription per app
  // shell — child components don't open their own; they read invalidated
  // queries via TanStack Query.
  useRealtimeUpdates();

  return (
    <div className="min-h-screen bg-canvas">
      <Sidebar />
      <CommandPalette />

      <motion.div
        animate={{ paddingLeft: collapsed ? 68 : 248 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className={cn("min-h-screen flex flex-col")}
      >
        <Topbar />
        <main className="flex-1 px-4 lg:px-8 py-6 lg:py-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </motion.div>
    </div>
  );
}
