"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Network,
  Activity,
  CheckCircle2,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/branding/logo";
import { AmbientMesh } from "@/components/branding/ambient-mesh";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-screen relative isolate flex flex-col">
      <AmbientMesh />

      {/* Top nav */}
      <header className="relative z-10 px-6 lg:px-10 h-16 flex items-center justify-between">
        <Logo />
        <nav className="hidden md:flex items-center gap-7 text-sm">
          <Link href="#features" className="text-fg-secondary hover:text-fg transition-colors">
            Platform
          </Link>
          <Link href="#how" className="text-fg-secondary hover:text-fg transition-colors">
            How it works
          </Link>
          <Link href="#trust" className="text-fg-secondary hover:text-fg transition-colors">
            Compliance
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login">
            <Button variant="ghost" size="sm">
              Sign in
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button size="sm" className="bg-brand-500 hover:bg-brand-600 text-white">
              Open platform
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 px-6 lg:px-10 pt-16 lg:pt-24 pb-16 max-w-6xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-7 max-w-3xl"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface/60 backdrop-blur-sm px-3 py-1 text-xs font-medium text-fg-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-risk-low animate-pulse" />
            <span>SentinelX 2.0 — agentic AML investigation now in beta</span>
            <ArrowRight className="h-3 w-3" />
          </div>

          <h1 className="text-display-lg lg:text-[3.5rem] lg:leading-[1.05] tracking-tight">
            Anti-money-laundering
            <br />
            <span className="text-fg-secondary">that thinks like an analyst.</span>
          </h1>

          <p className="text-lg text-fg-secondary max-w-xl leading-relaxed">
            Tetraguard combines real-time transaction monitoring, network intelligence, and an
            agentic AI investigator into one operations platform — built for compliance teams
            who need to move fast without missing anything.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link href="/dashboard">
              <Button size="lg" className="bg-brand-500 hover:bg-brand-600 text-white h-11 px-5">
                Open platform
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
            </Link>
            <Link href="/sentinel">
              <Button variant="outline" size="lg" className="h-11 px-5">
                <Sparkles className="h-4 w-4 mr-1.5 text-brand-500" />
                See SentinelX
              </Button>
            </Link>
          </div>

          {/* Logos / trust strip */}
          <div className="pt-8 flex items-center gap-6 text-xs text-fg-muted">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-risk-low" />
              <span>SOC 2 Type II</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-risk-low" />
              <span>ISO 27001</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-risk-low" />
              <span>FATF-aligned</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-risk-low" />
              <span>GDPR + DPDP</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Feature grid */}
      <section id="features" className="relative z-10 px-6 lg:px-10 pb-20 max-w-6xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              icon: Activity,
              title: "Real-time monitoring",
              body: "Stream millions of transactions through configurable rules with sub-second alert generation.",
            },
            {
              icon: Sparkles,
              title: "SentinelX AI",
              body: "An agentic investigator that drafts STRs, explains why an alert fired, and answers your questions.",
            },
            {
              icon: Network,
              title: "Network intelligence",
              body: "Surface shell-company rings and money-flow patterns across 5+ degrees of separation.",
            },
            {
              icon: ShieldCheck,
              title: "Audit-grade trail",
              body: "Append-only, cryptographically-anchored logs of every action — built for SOC2 and regulators.",
            },
          ].map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.4, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="group rounded-xl border border-border-subtle bg-surface/60 backdrop-blur-sm p-5 hover:border-border hover:bg-surface transition-all"
            >
              <div className="h-9 w-9 rounded-lg bg-brand-50 dark:bg-brand-50/30 text-brand-600 dark:text-brand-500 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                <f.icon className="h-4 w-4" strokeWidth={2} />
              </div>
              <h3 className="text-sm font-semibold text-fg mb-1">{f.title}</h3>
              <p className="text-sm text-fg-secondary leading-relaxed">{f.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Stats strip */}
      <section className="relative z-10 px-6 lg:px-10 pb-24 max-w-6xl mx-auto w-full">
        <div className="rounded-2xl border border-border-subtle bg-surface/60 backdrop-blur-sm p-8 lg:p-10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { value: "$2.4B", label: "Daily transaction volume monitored" },
            { value: "94.7%", label: "True-positive rate (vs. 31% industry avg)" },
            { value: "< 80ms", label: "Median scoring latency" },
            { value: "12,000+", label: "Investigations completed" },
          ].map((s) => (
            <div key={s.label}>
              <div className="text-display text-fg tabular">{s.value}</div>
              <div className="text-sm text-fg-secondary mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 mt-auto px-6 lg:px-10 py-8 border-t border-border-subtle bg-surface/40 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-fg-muted">
          <div className="flex items-center gap-2">
            <Logo size="sm" />
            <span>· © {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="#" className="hover:text-fg transition-colors">Privacy</Link>
            <Link href="#" className="hover:text-fg transition-colors">Terms</Link>
            <Link href="#" className="hover:text-fg transition-colors">Security</Link>
            <Link href="#" className="hover:text-fg transition-colors">Status</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
