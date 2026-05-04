"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { useUiStore } from "@/stores/ui.store";
import { NAV } from "@/config/nav";
import { Plus, FileText, ShieldAlert, Search, Sparkles } from "lucide-react";

export function CommandPalette() {
  const open = useUiStore((s) => s.commandPaletteOpen);
  const setOpen = useUiStore((s) => s.setCommandPalette);
  const router = useRouter();

  // ⌘K / Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(!open);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, setOpen]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const allNavItems = NAV.flatMap((section) =>
    section.items.map((item) => ({ ...item, section: section.label }))
  );

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search alerts, cases, customers, or jump to a page…" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        <CommandGroup heading="Quick actions">
          <CommandItem onSelect={() => go("/cases?new=1")}>
            <Plus className="h-4 w-4 mr-2 text-fg-muted" />
            <span>Create new case</span>
            <CommandShortcut>⌘N</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => go("/sentinel")}>
            <Sparkles className="h-4 w-4 mr-2 text-brand-500" />
            <span>Ask SentinelX</span>
            <CommandShortcut>⌘J</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => go("/sanctions?screen=1")}>
            <ShieldAlert className="h-4 w-4 mr-2 text-fg-muted" />
            <span>Run sanctions screening</span>
          </CommandItem>
          <CommandItem onSelect={() => go("/audit-logs")}>
            <FileText className="h-4 w-4 mr-2 text-fg-muted" />
            <span>View audit log</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Navigation">
          {allNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <CommandItem
                key={item.href}
                value={`${item.label} ${item.section}`}
                onSelect={() => go(item.href)}
              >
                <Icon className="h-4 w-4 mr-2 text-fg-muted" />
                <span>{item.label}</span>
                <span className="ml-auto text-xs text-fg-muted">{item.section}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Search">
          <CommandItem disabled>
            <Search className="h-4 w-4 mr-2 text-fg-muted" />
            <span className="text-fg-muted">
              Type to search alerts, cases, customers…
            </span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
