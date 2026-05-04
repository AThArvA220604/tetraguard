"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { invalidateAfter } from "@/lib/query/invalidation";
import { useRealtimeStore } from "@/stores/realtime.store";

/**
 * Real-time subscription hook.
 *
 * Mounted ONCE at the app shell level (provides global event delivery).
 * Subscribes to `/api/events` via EventSource, and bridges each event into:
 *   - The right TanStack Query invalidation namespaces
 *   - A user-visible toast for high-severity alerts
 *
 * Reconnection: EventSource handles this natively. If the connection drops,
 * the browser reconnects with exponential backoff. We only intervene to log
 * persistent failures.
 *
 * Memory safety: the subscription is closed on unmount. In React strict mode
 * (dev double-effect) the close fires after the first mount, which would
 * normally cause a brief reconnect — fine, but we use a ref guard to skip
 * the duplicate effect entirely so dev logs stay clean.
 */

interface UseRealtimeUpdatesOptions {
  /** Disable toasts (e.g. during demos / screenshots). Default: enabled. */
  toasts?: boolean;
}

export function useRealtimeUpdates({ toasts: showToasts = true }: UseRealtimeUpdatesOptions = {}) {
  const qc = useQueryClient();
  const sourceRef = useRef<EventSource | null>(null);
  const setState = useRealtimeStore((s) => s.setState);
  const recordEvent = useRealtimeStore((s) => s.recordEvent);

  useEffect(() => {
    // Avoid double-connecting in strict mode dev
    if (sourceRef.current) return;

    const source = new EventSource("/api/events");
    sourceRef.current = source;

    source.addEventListener("open", () => setState("live"));

    // ---- Transaction scored ----
    source.addEventListener("transaction.scored", (raw) => {
      recordEvent();
      try {
        const data = JSON.parse((raw as MessageEvent).data) as {
          transactionId: string;
          finalScore: number;
          status: string;
          mlAvailable: boolean;
        };
        // Invalidate the affected namespaces. We treat tx scoring as
        // equivalent to a flag mutation for cache purposes.
        invalidateAfter(qc, "transaction.flag");
        if (showToasts && (data.status === "blocked" || data.status === "flagged")) {
          toast(
            data.status === "blocked"
              ? `Transaction blocked (score ${data.finalScore})`
              : `Transaction flagged (score ${data.finalScore})`,
            {
              description: data.mlAvailable
                ? "Rule engine + ML model both consulted"
                : "Rule engine only — ML service unavailable",
            }
          );
        }
      } catch (error) {
        console.error("[realtime] Bad transaction.scored payload:", error);
      }
    });

    // ---- Alert created ----
    source.addEventListener("alert.created", (raw) => {
      recordEvent();
      try {
        const data = JSON.parse((raw as MessageEvent).data) as {
          alertId: string;
          customerId: string;
          severity: string;
        };
        invalidateAfter(qc, "alert.assign"); // alerts namespace + dashboard
        if (showToasts && (data.severity === "critical" || data.severity === "high")) {
          toast.warning(`New ${data.severity} alert raised`, {
            description: `Click alerts to investigate`,
            action: {
              label: "View",
              onClick: () => {
                window.location.href = "/alerts";
              },
            },
          });
        }
      } catch (error) {
        console.error("[realtime] Bad alert.created payload:", error);
      }
    });

    // ---- Case transitioned ----
    source.addEventListener("case.transitioned", () => {
      recordEvent();
      invalidateAfter(qc, "case.transition");
    });

    // ---- Connection lifecycle ----
    source.addEventListener("error", () => {
      // EventSource auto-reconnects; we reflect state in the store so the
      // topbar indicator can show "connecting" while it reconnects.
      if (source.readyState === EventSource.CLOSED) {
        setState("offline");
        console.warn("[realtime] Stream closed, browser will reconnect");
      } else {
        setState("connecting");
      }
    });

    return () => {
      source.close();
      sourceRef.current = null;
      setState("offline");
    };
  }, [qc, showToasts, setState, recordEvent]);
}
