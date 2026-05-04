"use client";

import { useState } from "react";
import { Search, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useScreenSanctions } from "../hooks/use-sanctions";
import type { ScreeningInput, ScreeningResult } from "../types";

interface ScreeningFormProps {
  onResult: (result: ScreeningResult) => void;
}

export function ScreeningForm({ onResult }: ScreeningFormProps) {
  const [input, setInput] = useState<ScreeningInput>({
    fullName: "",
    type: "individual",
  });
  const screen = useScreenSanctions();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.fullName.trim()) return;
    const result = await screen.mutateAsync(input);
    onResult(result);
  };

  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader>
        <CardTitle className="text-h3">New screening</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="fullName" className="text-sm font-medium">
                Full legal name
              </Label>
              <Input
                id="fullName"
                value={input.fullName}
                onChange={(e) => setInput({ ...input, fullName: e.target.value })}
                placeholder="e.g. Mohammed Hassan Al-Sayed or Aurora Capital Partners"
                required
                autoFocus
                className="bg-surface border-border-subtle"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="type" className="text-sm font-medium">Type</Label>
              <div className="inline-flex rounded-md border border-border-subtle bg-subtle p-0.5 w-full">
                {(["individual", "business"] as const).map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => setInput({ ...input, type: t })}
                    className={
                      "flex-1 px-3 h-8 text-sm font-medium rounded-[5px] transition-colors capitalize " +
                      (input.type === t
                        ? "bg-surface text-fg shadow-xs"
                        : "text-fg-muted hover:text-fg")
                    }
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="country" className="text-sm font-medium">Country (ISO 2)</Label>
              <Input
                id="country"
                maxLength={2}
                value={input.countryCode ?? ""}
                onChange={(e) => setInput({ ...input, countryCode: e.target.value.toUpperCase() })}
                placeholder="US"
                className="bg-surface border-border-subtle uppercase"
              />
            </div>

            {input.type === "individual" && (
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="dob" className="text-sm font-medium">
                  Date of birth (optional, improves accuracy)
                </Label>
                <Input
                  id="dob"
                  type="date"
                  value={input.dateOfBirth ?? ""}
                  onChange={(e) => setInput({ ...input, dateOfBirth: e.target.value })}
                  className="bg-surface border-border-subtle"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button
              type="submit"
              disabled={!input.fullName.trim() || screen.isPending}
              className="bg-brand-500 hover:bg-brand-600 text-white"
            >
              {screen.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                  Screening…
                </>
              ) : (
                <>
                  <Search className="h-4 w-4 mr-1.5" />
                  Run screening
                </>
              )}
            </Button>
            <p className="text-xs text-fg-muted">
              Screens against OFAC SDN, UN Consolidated, EU FSL, UK HMT, PEP, and Adverse Media lists.
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
