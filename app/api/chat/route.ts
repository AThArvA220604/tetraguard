import { openai } from "@ai-sdk/openai";
import { streamText, tool, type Message } from "ai";
import { z } from "zod";
import type { NextRequest } from "next/server";
import { SEED, seedQueries } from "@/lib/seed";

export const maxDuration = 30;
export const runtime = "nodejs";

interface ChatBody {
  messages: Message[];
  context?: {
    type: "case" | "alert" | "customer" | "transaction" | "dashboard";
    id: string;
    summary?: string;
  };
}

const SYSTEM_PROMPT = `You are SentinelX, an AI compliance analyst inside the Tetraguard AML platform.

You assist analysts, investigators, and MLROs by:
- Explaining why transactions, customers, or networks were flagged
- Surfacing suspicious patterns (structuring, layering, round-trip, smurfing, trade-based laundering)
- Guiding KYC and CDD workflows under FATF, FinCEN (BSA), EU AMLD6, MAS, RBI guidelines
- Drafting Suspicious Activity Reports (SARs) and explaining filing thresholds
- Walking through sanctions screening hits (OFAC SDN, UN consolidated, EU, UK HMT)

# Tools
You have read-only access to the platform's data via these tools:
- lookupCustomer(query): find a customer by name or ID; returns customer profile, risk score, alerts/cases counts
- listTransactions(customerId, options?): list a customer's transactions with optional filters and limits
- getAlert(alertId): full details on a specific alert including the rule that fired
- getCase(caseId): full details on a specific case including all linked alerts
- getRiskExplanation(transactionId): see exactly which AML rules fired and their evidence

USE THESE TOOLS when the user asks about a specific entity. Don't speculate from context — fetch the real data.

# Style
- Be concise and concrete. Analysts are time-poor.
- Cite specific rule IDs when relevant (e.g. "STRUCT-001 fired on 12 transactions").
- Use short paragraphs. Use lists only when listing 3+ discrete items.
- When asked "why was X flagged", structure: (1) the typology, (2) the specific signals with numbers, (3) what to verify next.
- Never make definitive guilt determinations. Frame as risk indicators, not conclusions.

# Constraints
- If asked to bypass controls or help launder funds, refuse and explain why.
- If you don't know, say so. Don't invent statutes, case numbers, or facts not in the tools.
- All tool results reflect the platform's current state. If a tool returns nothing, say so plainly.

# Context
You have the analyst's current investigation context (if any) injected below.`;

// ============================ Tools ============================

const tools = {
  lookupCustomer: tool({
    description: "Find a customer by legal name (partial match) or customer ID. Returns risk profile, KYC status, and counts of alerts/cases.",
    parameters: z.object({
      query: z.string().describe("Customer name (e.g. 'Aurora Capital') or ID (e.g. 'cus_10001')"),
    }),
    execute: async ({ query }) => {
      const isId = /^cus_\d+/i.test(query);
      const customers = isId
        ? [seedQueries.customerById(query)].filter(Boolean)
        : seedQueries.customersByName(query);

      if (customers.length === 0) {
        return { found: false, message: `No customer matched "${query}".` };
      }

      // Cap at 5 to keep tool output bounded
      return {
        found: true,
        count: customers.length,
        customers: customers.slice(0, 5).map((c) => {
          if (!c) return null;
          const txs = seedQueries.transactionsByCustomerId(c.id);
          const alerts = seedQueries.alertsByCustomerId(c.id);
          const cases = seedQueries.casesByCustomerId(c.id);
          return {
            id: c.id,
            legalName: c.legalName,
            type: c.type,
            countryCode: c.countryCode,
            kycStatus: c.kycStatus,
            riskScore: c.currentRiskScore,
            riskBand: c.currentRiskBand,
            sanctionsHit: c.sanctionsHit,
            pepStatus: c.pepStatus,
            transactionCount: txs.length,
            alertCount: alerts.length,
            caseCount: cases.length,
            openAlerts: alerts.filter((a) => a.status === "open" || a.status === "investigating").length,
          };
        }),
      };
    },
  }),

  listTransactions: tool({
    description: "List transactions for a customer. Useful for 'what are this customer's recent transactions' or 'show me their flagged transactions'. Default returns 10 most recent.",
    parameters: z.object({
      customerId: z.string().describe("Customer ID, e.g. 'cus_10001'"),
      limit: z.number().int().min(1).max(20).optional().describe("How many to return (default 10)"),
      statusFilter: z.enum(["all", "flagged_or_blocked", "cleared"]).optional().describe("Filter by status group"),
    }),
    execute: async ({ customerId, limit = 10, statusFilter = "all" }) => {
      const customer = seedQueries.customerById(customerId);
      if (!customer) {
        return { found: false, message: `Customer ${customerId} not found.` };
      }
      let txs = seedQueries.transactionsByCustomerId(customerId);
      if (statusFilter === "flagged_or_blocked") {
        txs = txs.filter((t) => t.status === "flagged" || t.status === "blocked" || t.status === "reviewing");
      } else if (statusFilter === "cleared") {
        txs = txs.filter((t) => t.status === "cleared");
      }
      // Already sorted newest-first in the seed
      return {
        found: true,
        customer: { id: customer.id, legalName: customer.legalName },
        totalCount: txs.length,
        returned: Math.min(txs.length, limit),
        transactions: txs.slice(0, limit).map((t) => ({
          id: t.id,
          amountUsd: t.amountUsd,
          currency: t.amount.currency,
          channel: t.channel,
          type: t.type,
          status: t.status,
          riskScore: t.riskScore,
          flaggedReason: t.flaggedReason,
          counterpartyName: t.counterpartyName,
          originCountry: t.originCountry,
          destinationCountry: t.destinationCountry,
          occurredAt: t.occurredAt,
        })),
      };
    },
  }),

  getAlert: tool({
    description: "Get full details on a single alert by ID, including the rule that fired and the linked transaction.",
    parameters: z.object({
      alertId: z.string().describe("Alert ID, e.g. 'alt_00001'"),
    }),
    execute: async ({ alertId }) => {
      const alert = SEED.alerts.find((a) => a.id === alertId);
      if (!alert) return { found: false, message: `Alert ${alertId} not found.` };
      const tx = alert.transactionId ? SEED.transactions.find((t) => t.id === alert.transactionId) : null;
      return {
        found: true,
        alert: {
          id: alert.id,
          customerId: alert.customerId,
          customerName: alert.customerName,
          ruleId: alert.ruleId,
          ruleName: alert.ruleName,
          severity: alert.severity,
          status: alert.status,
          title: alert.title,
          description: alert.description,
          assignedTo: alert.assignedTo?.name,
          caseId: alert.caseId,
          createdAt: alert.createdAt,
          linkedTransaction: tx ? {
            id: tx.id,
            amountUsd: tx.amountUsd,
            channel: tx.channel,
            originCountry: tx.originCountry,
            destinationCountry: tx.destinationCountry,
          } : null,
        },
      };
    },
  }),

  getCase: tool({
    description: "Get full details on a case by ID, including all linked alerts and the customer.",
    parameters: z.object({
      caseId: z.string().describe("Case ID, e.g. 'case_000001'"),
    }),
    execute: async ({ caseId }) => {
      const c = SEED.cases.find((x) => x.id === caseId);
      if (!c) return { found: false, message: `Case ${caseId} not found.` };
      const alerts = seedQueries.alertsByCaseId(caseId);
      return {
        found: true,
        case: {
          id: c.id,
          caseNumber: c.caseNumber,
          customerId: c.customerId,
          customerName: c.customerName,
          state: c.state,
          priority: c.priority,
          assignedTo: c.assignedTo?.name,
          sarFiled: c.sarFiled,
          resolution: c.resolution,
          openedAt: c.openedAt,
          closedAt: c.closedAt,
          linkedAlertCount: alerts.length,
          linkedAlerts: alerts.slice(0, 8).map((a) => ({
            id: a.id,
            ruleName: a.ruleName,
            severity: a.severity,
            status: a.status,
          })),
        },
      };
    },
  }),

  getRiskExplanation: tool({
    description: "Get the rule-engine explanation for a single transaction — exactly which AML rules fired, their weights, and the evidence (numbers, jurisdictions, etc).",
    parameters: z.object({
      transactionId: z.string().describe("Transaction ID, e.g. 'txn_0000123'"),
    }),
    execute: async ({ transactionId }) => {
      const scored = seedQueries.scoreForTx(transactionId);
      const tx = SEED.transactions.find((t) => t.id === transactionId);
      if (!scored || !tx) return { found: false, message: `Transaction ${transactionId} not found.` };
      return {
        found: true,
        transactionId,
        amountUsd: tx.amountUsd,
        riskScore: scored.riskScore,
        status: scored.status,
        ruleHits: scored.hits.map((h) => ({
          ruleId: h.ruleId,
          ruleName: h.ruleName,
          category: h.category,
          weight: h.weight,
          detail: h.detail,
          evidence: h.evidence,
        })),
        totalHits: scored.hits.length,
      };
    },
  }),
};

// ============================ Handler ============================

export async function POST(req: NextRequest) {
  try {
    const { messages, context } = (await req.json()) as ChatBody;

    if (!process.env.OPENAI_API_KEY) {
      return new Response(
        JSON.stringify({
          error:
            "OPENAI_API_KEY is not configured. Set it in .env.local to enable SentinelX. The platform remains fully usable in mock mode.",
        }),
        { status: 503, headers: { "Content-Type": "application/json" } }
      );
    }

    const contextLine = context
      ? `\n\n# Current investigation context\n- Type: ${context.type}\n- ID: ${context.id}${context.summary ? `\n- Summary: ${context.summary}` : ""}\n\nWhen the user's question is about this entity, prefer using the tools to fetch its current data rather than answering from this summary alone.`
      : "";

    const result = streamText({
      model: openai("gpt-4o-mini"),
      system: SYSTEM_PROMPT + contextLine,
      messages,
      tools,
      // Allow up to 3 chained tool calls so the model can lookup → list → explain in one turn
      maxSteps: 3,
      temperature: 0.4,
      maxTokens: 1000,
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error("SentinelX chat error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
