import { create } from "zustand";

/**
 * Shared state for the real-time event stream.
 *
 * `useRealtimeUpdates` (mounted once in AppShell) is the writer — it updates
 * `state` based on its EventSource lifecycle. Read-only consumers (the topbar
 * indicator, dashboard freshness badges, etc.) just read from this store.
 *
 * Keeping connection state in a Zustand store means we have ONE EventSource
 * per tab no matter how many components want to know whether it's alive.
 */

export type RealtimeStreamState = "connecting" | "live" | "offline";

interface RealtimeStore {
  state: RealtimeStreamState;
  // Number of events received this session — useful for "x updates" UI bits
  eventsReceived: number;
  setState: (state: RealtimeStreamState) => void;
  recordEvent: () => void;
}

export const useRealtimeStore = create<RealtimeStore>((set) => ({
  state: "connecting",
  eventsReceived: 0,
  setState: (state) => set({ state }),
  recordEvent: () => set((s) => ({ eventsReceived: s.eventsReceived + 1 })),
}));
