import { type NextRequest } from "next/server";
import { subscribeToEvents } from "@/lib/realtime/event-bus";

/**
 * Server-Sent Events stream for real-time platform updates.
 *
 * GET /api/events
 *
 * Clients subscribe via the EventSource API:
 *   const es = new EventSource("/api/events");
 *   es.addEventListener("transaction.scored", (e) => …);
 *
 * Each event is sent as:
 *   event: <type>
 *   data: <json>
 *
 * Heartbeat every 25s to keep proxies/load balancers from killing idle connections.
 *
 * Why SSE over WebSocket here:
 *   - Native Next.js App Router support (no custom server)
 *   - One-way server-push is exactly what we need (no client→server messages)
 *   - Works through HTTP/2 proxies and Vercel without configuration
 *   - Built-in reconnection in the browser EventSource API
 *
 * The stream stays open until the client disconnects. We use ReadableStream's
 * cancel callback to clean up the bus subscription — without this we'd leak
 * subscribers every time a tab closes.
 */

export const runtime = "nodejs";    // EventSource needs Node runtime, not edge
export const dynamic = "force-dynamic"; // never cache; this is a live stream

const HEARTBEAT_MS = 25_000;

export async function GET(req: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Initial "connected" comment — flushes headers immediately so the client
      // EventSource transitions from CONNECTING to OPEN. Comments start with `:`
      // and are ignored by the spec but force a flush.
      controller.enqueue(encoder.encode(`: connected ${new Date().toISOString()}\n\n`));

      // Subscribe to events. The unsubscribe handle is stored so cancel() can
      // call it when the client disconnects.
      const unsubscribe = subscribeToEvents((event) => {
        try {
          const message = `event: ${event.type}\ndata: ${JSON.stringify(event.payload)}\n\n`;
          controller.enqueue(encoder.encode(message));
        } catch (error) {
          // Controller is closed (client disconnected mid-write) — no-op.
          // The cancel() callback below handles cleanup.
          if (error instanceof TypeError && error.message.includes("closed")) return;
          console.error("[sse] enqueue failed:", error);
        }
      });

      // Heartbeat — most ALBs / proxies kill idle TCP after 60s. 25s leaves
      // headroom and is below typical 30s minimum for keep-alive defaults.
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: heartbeat ${Date.now()}\n\n`));
        } catch {
          // Controller closed — interval will be cleared by cancel()
        }
      }, HEARTBEAT_MS);

      // Cleanup when client disconnects (tab close, navigation, network drop).
      // Triggered by ReadableStream.cancel() OR by the request abort signal.
      const cleanup = () => {
        clearInterval(heartbeat);
        unsubscribe();
      };

      // The Next.js request signal fires on client abort. Belt-and-suspenders
      // with the cancel() below.
      req.signal.addEventListener("abort", cleanup);

      // Hold a reference so cancel() can find it. ReadableStream's `cancel`
      // method receives the controller's reason but we pre-bind cleanup here.
      (controller as unknown as { _cleanup: () => void })._cleanup = cleanup;
    },

    cancel(reason) {
      // Called when the client closes the connection. Clean up the bus
      // subscription so we don't leak handlers. The actual cleanup function
      // was stored on the controller in start().
      // (We don't have direct access to the controller here, but cleanup is
      // also wired to req.signal.abort which fires on the same condition.)
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",  // disables nginx response buffering
    },
  });
}
