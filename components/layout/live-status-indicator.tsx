"use client";

import { useRealtimeStore } from "@/stores/realtime.store";
import { cn } from "@/lib/utils";

/**
 * Topbar indicator showing whether the SSE event stream is connected.
 *
 * Reads connection state from `useRealtimeStore`, which is written by the
 * single useRealtimeUpdates() mounted at AppShell. This means we keep ONE
 * EventSource per tab — adding more components like this one is free.
 *
 * Three visual states:
 *   - "live"        — green pulsing dot, ring of life
 *   - "connecting"  — yellow dot, EventSource is reconnecting
 *   - "offline"     — red dot, no stream available
 */

export function LiveStatusIndicator() {
  const state = useRealtimeStore((s) => s.state);
  const eventsReceived = useRealtimeStore((s) => s.eventsReceived);

  const dotClass =
    state === "live" ? "bg-status-success" :
    state === "connecting" ? "bg-status-warning" :
    "bg-risk-critical";

  const label =
    state === "live" ? "Live" :
    state === "connecting" ? "Connecting" :
    "Offline";

  return (
    <div
      className="hidden lg:flex items-center gap-1.5 px-2 h-7 rounded-md text-[11px] font-medium text-fg-muted"
      title={`Real-time stream: ${label} · ${eventsReceived} event${eventsReceived === 1 ? "" : "s"} received`}
    >
      <span className="relative flex h-1.5 w-1.5">
        <span className={cn("absolute inset-0 rounded-full", dotClass)} />
        {state === "live" && (
          <span className={cn("absolute inset-0 rounded-full animate-ping opacity-60", dotClass)} />
        )}
      </span>
      <span>{label}</span>
    </div>
  );
}
