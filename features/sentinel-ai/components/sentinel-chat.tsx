"use client";

import { useChat } from "ai/react";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Send, Sparkles, User, AlertCircle, Square, Wrench, CheckCircle2 } from "lucide-react";
import { SuggestedPrompts } from "./suggested-prompts";
import { cn } from "@/lib/utils";
import type { SentinelChatContext } from "../types";

interface SentinelChatProps {
  context?: SentinelChatContext;
  className?: string;
}

export function SentinelChat({ context, className }: SentinelChatProps) {
  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    error,
    stop,
    setInput,
  } = useChat({
    api: "/api/chat",
    body: { context },
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll on new content
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (!inputRef.current) return;
    inputRef.current.style.height = "auto";
    inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 160)}px`;
  }, [input]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading) {
        (e.target as HTMLTextAreaElement).form?.requestSubmit();
      }
    }
  };

  const handleSuggestion = (prompt: string) => {
    setInput(prompt);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  return (
    <div
      className={cn(
        "flex flex-col h-full rounded-xl border border-border-subtle bg-surface overflow-hidden",
        className
      )}
    >
      {/* Header */}
      <header className="border-b border-border-subtle px-4 py-3 flex items-center gap-2.5 shrink-0">
        <span className="h-7 w-7 rounded-md bg-brand-50 dark:bg-brand-50/40 flex items-center justify-center">
          <Sparkles className="h-3.5 w-3.5 text-brand-600 dark:text-brand-500" />
        </span>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-fg">SentinelX Assistant</h3>
          {context ? (
            <p className="text-xs text-fg-muted truncate">
              Context: <span className="capitalize">{context.type}</span>{" "}
              <span className="font-mono">{context.id}</span>
            </p>
          ) : (
            <p className="text-xs text-fg-muted">Ask about patterns, customers, or compliance</p>
          )}
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <SuggestedPrompts context={context} onSelect={handleSuggestion} />
        ) : (
          <div className="px-4 py-4 space-y-4">
            {messages.map((m, idx) => (
              <ChatMessage key={m.id} message={m} isLast={idx === messages.length - 1 && isLoading} />
            ))}
            {error && (
              <div className="rounded-lg border border-risk-critical/30 bg-risk-critical-bg p-3 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-risk-critical mt-0.5 shrink-0" />
                <div className="text-xs text-fg-secondary">
                  <p className="font-medium text-fg">Couldn't reach SentinelX</p>
                  <p className="mt-1">
                    {error.message ?? "Check OPENAI_API_KEY in .env.local. The rest of the platform works in mock mode."}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="border-t border-border-subtle p-3 shrink-0">
        <div className="relative flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={handleInputChange}
            onKeyDown={onKeyDown}
            placeholder={
              context
                ? `Ask about this ${context.type}…`
                : "Ask SentinelX anything about AML, KYC, or this platform…"
            }
            rows={1}
            disabled={isLoading}
            className="flex-1 resize-none px-3 py-2.5 text-sm bg-subtle border border-transparent rounded-lg focus:outline-none focus:border-brand-500 focus:bg-surface focus:ring-2 focus:ring-brand-500/20 transition-colors placeholder:text-fg-muted disabled:opacity-60"
          />
          {isLoading ? (
            <button
              type="button"
              onClick={stop}
              className="h-10 w-10 rounded-lg flex items-center justify-center bg-subtle hover:bg-muted text-fg-secondary transition-colors shrink-0"
              aria-label="Stop generating"
            >
              <Square className="h-4 w-4" fill="currentColor" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="h-10 w-10 rounded-lg flex items-center justify-center bg-brand-500 hover:bg-brand-600 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
              aria-label="Send"
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="text-[11px] text-fg-muted mt-2 px-1">
          SentinelX provides decision support, not decisions. All conversations are logged.
        </p>
      </form>
    </div>
  );
}

function ChatMessage({ message, isLast }: { message: ReturnType<typeof useChat>["messages"][number]; isLast: boolean }) {
  const isUser = message.role === "user";
  // The Vercel AI SDK populates `toolInvocations` at runtime on assistant messages
  // when tools fire, but it isn't exposed in the public Message type until v4.
  // Narrow access here keeps the rest of the component fully typed.
  const toolInvocations = (message as { toolInvocations?: ToolInvocation[] }).toolInvocations;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn("flex gap-3", isUser && "flex-row-reverse")}
    >
      <div
        className={cn(
          "h-7 w-7 rounded-full flex items-center justify-center shrink-0 mt-0.5",
          isUser ? "bg-subtle text-fg-secondary" : "bg-brand-500 text-white"
        )}
      >
        {isUser ? <User className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
      </div>
      <div className={cn("max-w-[85%] space-y-2", !isUser && "min-w-0")}>
        {/* Tool invocations render before the assistant text */}
        {toolInvocations && toolInvocations.length > 0 && (
          <div className="space-y-1.5">
            {toolInvocations.map((inv) => (
              <ToolInvocationCard key={inv.toolCallId} invocation={inv} />
            ))}
          </div>
        )}
        {/* Assistant/user text bubble — only render if there's content */}
        {message.content && (
          <div
            className={cn(
              "rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
              isUser ? "bg-brand-500 text-white" : "bg-subtle text-fg"
            )}
          >
            <ProseContent content={message.content} />
            {isLast && !isUser && message.content.length === 0 && (
              <span className="inline-block h-3.5 w-1 align-middle bg-fg/40 animate-pulse" />
            )}
          </div>
        )}
        {/* In-progress state: tools called but no text yet */}
        {isLast && !isUser && !message.content && toolInvocations && toolInvocations.length > 0 && (
          <div className="text-xs text-fg-muted px-1 flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand-500 animate-pulse" />
            Drafting response from tool results…
          </div>
        )}
      </div>
    </motion.div>
  );
}

interface ToolInvocation {
  toolCallId: string;
  toolName: string;
  args: Record<string, unknown>;
  state: "partial-call" | "call" | "result";
  result?: unknown;
}

/**
 * Surfaces tool calls as small inline chips. The user can see SentinelX
 * is fetching real data ("looking up Aurora Capital..." → "found 1 customer").
 * This is what makes tool-calling feel like a feature instead of a black box.
 */
function ToolInvocationCard({ invocation }: { invocation: ToolInvocation }) {
  const isComplete = invocation.state === "result";
  const argSummary = formatArgs(invocation.toolName, invocation.args);
  const resultSummary = isComplete ? formatResult(invocation.toolName, invocation.result) : null;

  return (
    <div className="rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs">
      <div className="flex items-center gap-2 text-fg-secondary">
        {isComplete ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-status-success shrink-0" />
        ) : (
          <Wrench className="h-3.5 w-3.5 text-brand-500 shrink-0 animate-pulse" />
        )}
        <span className="font-medium text-fg">{TOOL_LABELS[invocation.toolName] ?? invocation.toolName}</span>
        {argSummary && (
          <code className="font-mono text-[10px] px-1 py-0.5 rounded bg-overlay text-fg-muted truncate">
            {argSummary}
          </code>
        )}
      </div>
      {resultSummary && (
        <p className="mt-1 text-fg-muted">{resultSummary}</p>
      )}
    </div>
  );
}

const TOOL_LABELS: Record<string, string> = {
  lookupCustomer: "Looking up customer",
  listTransactions: "Fetching transactions",
  getAlert: "Loading alert",
  getCase: "Loading case",
  getRiskExplanation: "Reading rule engine output",
};

function formatArgs(toolName: string, args: Record<string, unknown>): string | null {
  if (!args) return null;
  const primary = args.query ?? args.customerId ?? args.alertId ?? args.caseId ?? args.transactionId;
  return primary ? String(primary) : null;
}

function formatResult(toolName: string, result: unknown): string | null {
  if (!result || typeof result !== "object") return null;
  const r = result as Record<string, unknown>;
  if (r.found === false) return String(r.message ?? "Not found");
  if (toolName === "lookupCustomer" && typeof r.count === "number") {
    return `Found ${r.count} ${r.count === 1 ? "customer" : "customers"}`;
  }
  if (toolName === "listTransactions" && typeof r.returned === "number") {
    return `Returned ${r.returned} of ${r.totalCount ?? "?"} transactions`;
  }
  if (toolName === "getRiskExplanation" && typeof r.totalHits === "number") {
    return `${r.totalHits} ${r.totalHits === 1 ? "rule" : "rules"} fired, score ${r.riskScore}`;
  }
  if (r.found === true) return "OK";
  return null;
}

/**
 * Minimal markdown-ish renderer.
 * Splits on \n\n for paragraphs, handles **bold** and lists at the line level.
 * For full markdown, swap in `react-markdown` later.
 */
function ProseContent({ content }: { content: string }) {
  const paragraphs = content.split(/\n\n+/).filter(Boolean);
  return (
    <div className="space-y-2">
      {paragraphs.map((p, i) => {
        const lines = p.split("\n");
        const isList = lines.every((l) => /^\s*[-*]\s/.test(l));
        if (isList) {
          return (
            <ul key={i} className="list-disc pl-5 space-y-0.5">
              {lines.map((l, j) => (
                <li key={j}>{renderInline(l.replace(/^\s*[-*]\s+/, ""))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="whitespace-pre-wrap">
            {renderInline(p)}
          </p>
        );
      })}
    </div>
  );
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={i} className="font-mono text-xs px-1 py-0.5 rounded bg-overlay">{part.slice(1, -1)}</code>;
    }
    return part;
  });
}
