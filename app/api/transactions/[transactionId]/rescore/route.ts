import { NextResponse, type NextRequest } from "next/server";
import { rescoreTransactionWithMl } from "@/lib/ml/actions";

/**
 * POST /api/transactions/:transactionId/rescore
 *
 * Triggers the rule + ML pipeline for a single transaction. In sync mode
 * (USE_QUEUE=false) returns the new combined score in the response body.
 * In async mode returns a jobId; the client can subscribe via WebSocket.
 *
 * Auth: in production this would be JWT-guarded. For the demo we trust
 * the existing session cookie (the platform's auth middleware handles
 * the platform routes; API routes inherit it via the auth.store).
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { transactionId: string } }
) {
  try {
    const result = await rescoreTransactionWithMl(params.transactionId);

    if (result.mode === "async") {
      return NextResponse.json(
        {
          status: "queued",
          jobId: result.jobId,
          transactionId: result.transactionId,
        },
        { status: 202 }
      );
    }

    return NextResponse.json({
      status: "scored",
      transactionId: result.transactionId,
      finalScore: result.combined!.finalScore,
      decision: result.combined!.status,
      ruleScore: result.combined!.ruleScore,
      mlScore: result.combined!.mlScore,
      modelVersion: result.combined!.modelVersion,
      reasoning: result.combined!.reasoning,
      durationMs: result.durationMs,
    });
  } catch (error) {
    console.error("Rescore API error:", error);
    const message = error instanceof Error ? error.message : "Internal error";
    const isClientError = message.includes("not found");
    return NextResponse.json(
      { error: message },
      { status: isClientError ? 404 : 500 }
    );
  }
}
