import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const ITEMS = [
  { label: "Customer", color: "bg-brand-500", note: "Investigation root" },
  { label: "Counterparty", color: "bg-fg-muted", note: "Direct counterparty" },
  { label: "Shell", color: "bg-risk-high", note: "Recently incorporated" },
  { label: "Intermediary", color: "bg-risk-medium", note: "Hop in fund flow" },
  { label: "High-risk", color: "bg-risk-critical", note: "Sanctioned / high score" },
];

export function NetworkLegend() {
  return (
    <Card className="bg-surface border-border-subtle">
      <CardHeader>
        <CardTitle className="text-h3">Legend</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {ITEMS.map((i) => (
          <div key={i.label} className="flex items-center gap-2.5">
            <span className={cn("h-3 w-3 rounded-full shrink-0", i.color)} />
            <div className="min-w-0">
              <p className="text-sm text-fg">{i.label}</p>
              <p className="text-[11px] text-fg-muted">{i.note}</p>
            </div>
          </div>
        ))}
        <div className="pt-3 mt-2 border-t border-border-subtle space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <svg width="40" height="6" aria-hidden>
              <line x1="0" y1="3" x2="40" y2="3" stroke="rgb(var(--border-strong))" strokeWidth="1.5" />
            </svg>
            <span className="text-fg-muted">Cleared flow</span>
          </div>
          <div className="flex items-center gap-2">
            <svg width="40" height="6" aria-hidden>
              <line x1="0" y1="3" x2="40" y2="3" stroke="rgb(var(--risk-critical))" strokeWidth="2.5" />
            </svg>
            <span className="text-fg-muted">Flagged flow</span>
          </div>
          <p className="text-[11px] text-fg-muted leading-snug pt-1">
            Edge thickness reflects total dollar flow.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
