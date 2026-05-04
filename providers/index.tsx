"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "./theme-provider";
import { QueryProvider } from "./query-provider";
import { Toaster } from "sonner";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <QueryProvider>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            classNames: {
              toast: "group toast group-[.toaster]:bg-surface group-[.toaster]:text-fg group-[.toaster]:border-border-subtle group-[.toaster]:shadow-md",
              description: "group-[.toast]:text-fg-secondary",
            },
          }}
        />
      </QueryProvider>
    </ThemeProvider>
  );
}
