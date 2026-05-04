"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Loader2, AlertCircle } from "lucide-react";
import { Logo } from "@/components/branding/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLogin } from "@/features/auth";
import { ApiError } from "@/lib/api/errors";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@tetraguard.com", password: "admin123" },
  { label: "MLRO", email: "mlro@tetraguard.com", password: "mlro1234" },
  { label: "Investigator", email: "investigator@tetraguard.com", password: "invest123" },
  { label: "Analyst", email: "analyst@tetraguard.com", password: "analyst1" },
];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const login = useLogin();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login.mutate({ email, password });
  };

  const fillDemo = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(account.email);
    setPassword(account.password);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 w-full max-w-[400px]"
    >
      <div className="rounded-xl border border-border-subtle bg-surface/80 backdrop-blur-md shadow-lg p-8">
        <Link href="/" className="inline-block mb-6">
          <Logo size="md" />
        </Link>

        <h1 className="text-h2 text-fg mb-1.5">Sign in to Tetraguard</h1>
        <p className="text-sm text-fg-secondary mb-6">
          Welcome back. Use your work credentials to continue.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-sm font-medium">Work email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
              autoFocus
              autoComplete="email"
              className="bg-surface border-border-subtle h-10"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <Link href="#" className="text-xs text-fg-muted hover:text-brand-500 transition-colors">
                Forgot password?
              </Link>
            </div>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
              className="bg-surface border-border-subtle h-10"
            />
          </div>

          {login.isError && (
            <div className="rounded-md border border-risk-critical/30 bg-risk-critical-bg p-2.5 flex items-start gap-2">
              <AlertCircle className="h-3.5 w-3.5 text-risk-critical mt-0.5 shrink-0" />
              <p className="text-xs text-fg-secondary">
                {login.error instanceof ApiError
                  ? login.error.message
                  : "Couldn't sign you in. Try again."}
              </p>
            </div>
          )}

          <Button
            type="submit"
            className="w-full bg-brand-500 hover:bg-brand-600 text-white h-10 mt-2"
            disabled={login.isPending}
          >
            {login.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Continue
                <ArrowRight className="h-4 w-4 ml-1" />
              </>
            )}
          </Button>
        </form>

        {/* Demo account shortcuts */}
        <div className="mt-6 pt-6 border-t border-border-subtle">
          <p className="text-xs text-fg-muted mb-2.5">Demo accounts (click to fill):</p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => fillDemo(account)}
                className="text-xs text-left px-2.5 py-1.5 rounded-md border border-border-subtle bg-surface hover:bg-subtle hover:border-border transition-colors"
              >
                <span className="block font-medium text-fg">{account.label}</span>
                <span className="block text-fg-muted truncate text-[11px]">{account.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-fg-muted">
        Need an account?{" "}
        <Link href="#" className="text-fg hover:text-brand-500 transition-colors">
          Talk to sales
        </Link>
      </p>
    </motion.div>
  );
}
