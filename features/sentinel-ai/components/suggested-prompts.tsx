"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import type { SentinelChatContext } from "../types";

interface SuggestedPromptsProps {
  context?: SentinelChatContext;
  onSelect: (prompt: string) => void;
}

const GENERIC_PROMPTS = [
  "Look up Aurora Capital Partners",
  "What patterns are in the open critical alerts right now?",
  "Show me the riskiest customer and explain why",
  "Explain structuring vs. smurfing for a new analyst",
];

const PROMPTS_BY_CONTEXT: Record<SentinelChatContext["type"], string[]> = {
  case: [
    "Summarize the key risk indicators for this case",
    "What additional evidence should I gather before escalating?",
    "Draft a SAR narrative based on what's in this case",
    "Are there similar past cases I should reference?",
  ],
  alert: [
    "Why did this alert fire? Walk me through the rule logic",
    "What's the strongest evidence supporting this alert?",
    "What would I need to dismiss this as a false positive?",
    "How does this alert compare to the customer's baseline?",
  ],
  customer: [
    "Summarize this customer's risk profile",
    "What KYC documents should I prioritize verifying?",
    "Are there sanctions or PEP concerns I should investigate further?",
    "Show me the customer's transaction patterns over the last 30 days",
  ],
  transaction: [
    "Why was this transaction flagged?",
    "What counterparty information should I verify?",
    "Is this transaction consistent with the customer's history?",
    "What's the next step in investigating this?",
  ],
  dashboard: GENERIC_PROMPTS,
};

export function SuggestedPrompts({ context, onSelect }: SuggestedPromptsProps) {
  const prompts = context ? PROMPTS_BY_CONTEXT[context.type] : GENERIC_PROMPTS;

  return (
    <div className="flex flex-col items-center justify-center text-center py-8 px-6 max-w-xl mx-auto">
      <div className="h-10 w-10 rounded-xl bg-brand-50 dark:bg-brand-50/40 flex items-center justify-center mb-3">
        <Sparkles className="h-5 w-5 text-brand-600 dark:text-brand-500" strokeWidth={1.75} />
      </div>
      <h2 className="text-h3 text-fg mb-1">SentinelX Assistant</h2>
      <p className="text-sm text-fg-secondary mb-6">
        {context
          ? `Asking about your current ${context.type}. I have its context already.`
          : "Ask about patterns, customers, transactions, or compliance procedures."}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
        {prompts.map((p, i) => (
          <motion.button
            key={p}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: i * 0.04 }}
            onClick={() => onSelect(p)}
            className="text-left text-sm text-fg-secondary p-3 rounded-lg border border-border-subtle bg-surface hover:bg-subtle hover:border-border hover:text-fg transition-colors"
          >
            {p}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
