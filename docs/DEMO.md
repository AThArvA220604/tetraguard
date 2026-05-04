# Tetraguard — Demo walkthrough

A 5-minute tour that exercises the full **detection → alert → investigation → action** workflow with real data flowing across every module.

The seed dataset includes 4 deliberately interesting customers. Use these as your demo anchors.

## The cast (your demo customers)

| Customer | Profile | What makes them interesting |
|---|---|---|
| **Aurora Capital Partners** (`cus_10001`) | High-risk, GB | Active structuring pattern across ~10 wires in the $9K–$10K band |
| **Crescent Holdings BV** (`cus_10002`) | High-risk, NL | Newly incorporated (60-day-old shell) with round-trip transactions |
| **Sandstone Ventures Ltd** (`cus_10003`) | High-risk + sanctions hit, RU | OFAC SDN match — every transaction triggers SANC-002 (weight 40) |
| **Mohammed Hassan Al-Sayed** (`cus_10004`) | High-risk + PEP, AE | Politically Exposed Person; PEP-over-threshold rule fires on $25K+ wires |

---

## 5-minute walkthrough

### 1. Start at the Dashboard (`/dashboard`)

Notice the KPI strip at the top — these numbers are computed from the live SEED state, not hardcoded. Open Alerts, Critical Cases, Pending KYC, Sanctions Hits 24h all reflect the actual platform state.

**Demo line:** "Every number on this dashboard derives from the same data the rest of the platform shows. There's no decorative figure anywhere."

Scroll to AI Insights. The 4 panels are derived from real patterns: top high-risk customer, most-active typology, sanctions exposure, FATF concentration.

### 2. Trace a flagged transaction (`/transactions`)

Filter to "Flagged" status. You'll see ~30-50 transactions. Click any one belonging to Aurora Capital — pick one with $9,400+ amount.

You land on the transaction detail. Notice the new **"Why this score?"** panel between Details and Timeline:

- Each rule that fired gets its own card with category badge, rule ID, weight contribution, and **the actual evidence** (`amount: $9,432`, `peerCount: 11`, `windowHours: 24`)
- The timeline reflects the rule fires (it shows "AML rule engine — 3 rules fired (STRUCT-001, FATF-001, BEH-001)" instead of a generic "scored" entry)
- The customer name **Aurora Capital Partners** is a link → go there

**Demo line:** "The risk score isn't a random number with a label. It's the sum of weighted rule contributions, and you can read each one."

### 3. Open the customer profile (`/customers/cus_10001`)

This is the unified pivot view. You see at a glance:

- **Stats strip:** total transactions, flagged transactions + dollars, open alerts, active cases
- **SentinelX summary** (purple gradient): a derived narrative: "Active structuring pattern across 14 wires. Customer has accumulated X alerts across Y flagged transactions, with 'Structuring near reporting threshold' firing 9× as the dominant pattern."
- **Recent transactions** (5 most recent) — click any → tx detail
- **Alerts** — same list of alerts but pivoted around this customer
- **Cases** in the sidebar with state pills, priority pills, SAR status
- **Investigate** quick-jumps: KYC profile, network graph, ask SentinelX

**Demo line:** "Every other module is a queue. This is the opposite — pivot around one customer, see everything across all modules. Same data, different orientation."

### 4. Open an alert and escalate it (`/alerts`)

Filter to Open + Critical. Pick any unresolved Sandstone Ventures alert. Click "Escalate" (or open and use the case-creation action).

Watch the cascade:

- ✅ Alert status → escalated
- ✅ A new case is auto-created with that alert linked
- ✅ Audit log gets two entries: "alert.update" + "case.create"
- ✅ Dashboard alert counts move

Toast: "Escalated to case TG-2026-04XXX"

**Demo line:** "One click and three downstream systems update. Cases service, audit service, and the dashboard all stay consistent because every mutation goes through one cascading layer."

### 5. Walk through a case (`/cases`)

Open the case you just created. You see:

- The CaseStateStrip showing the 6-state lifecycle with current position highlighted
- All linked alerts (initially just 1 — the one you escalated from)
- A timeline showing case events (creation, alert link, transitions)
- State transition buttons (only those allowed from the current state, gated by RBAC)

Transition to "Pending review" → linked alerts mirror the state. Transition to "Closed" → linked alerts go to "resolved", `closedAt` is set, audit entries written.

### 6. Ask SentinelX a question (`/sentinel`)

Open the chat panel. Try:

> **"Look up Aurora Capital Partners"**

Watch the inline tool-call card appear (`Looking up customer · Aurora Capital Partners` → `Found 1 customer`). SentinelX summarizes the real risk profile, alert count, and case count.

Then:

> **"Show me Aurora's flagged transactions"**

Two chained tool calls execute (lookupCustomer → listTransactions with filter). You get a real summary based on actual data, not a hallucination.

Try:

> **"Why was txn_0000123 flagged?"**

(Use a real txn ID from Aurora's recent transactions.) SentinelX calls `getRiskExplanation`, gets the actual rule hits, and explains in narrative form.

**Demo line:** "The chat isn't generating from training data — it's reading the platform's live state via 5 read-only tools. If a customer doesn't exist, it says so. If a rule didn't fire, it doesn't claim it did."

### 7. Review the audit log (`/audit-logs`)

Filter to your demo session. Every action you took above is here with full diffs (`before` / `after` JSON). The blue banner reminds users this is an append-only log; rows can never be edited or deleted.

**Demo line:** "Every state-changing operation in this platform writes here automatically. The audit log isn't an afterthought — it's how regulators verify what happened."

---

## Hidden gems to mention if asked

- **The same `lib/aml/rule-engine.ts` runs at seed time AND at runtime.** Re-flagging a transaction calls the same scorer that produced the original score.
- **The dashboard heatmap is derived.** Geo × typology cells are computed from actual rule fires, not faked.
- **The network graph uses real customer IDs.** `cus_10001` (Aurora) is the root node — same ID as on the customer profile page.
- **`MOCK_CUSTOMERS` doesn't exist.** Only `SEED.customers`. Mutating one entity in one place is visible in all places.
- **`OPENAI_API_KEY` is optional.** Without it, the chat returns a graceful 503 with a friendly message; everything else works.

## What to break if you want to show the system catches it

1. Try to transition a case from `closed` → `investigating` — the buttons aren't there because the state machine doesn't allow it.
2. Sign in as Analyst (`analyst@tetraguard.com` / `analyst1`) — most action buttons disappear because of RBAC. The Roles tab in Settings shows the full matrix.
3. Try `OPENAI_API_KEY` removal — chat fails gracefully, the rest of the platform works exactly as before.

---

## What this demo intentionally doesn't show

- A real backend (the deployment plan covers this; the in-memory store is a drop-in replacement)
- Real document storage (KYC docs are synthesized; production would use S3 + KMS)
- Production sanctions feeds (mocked OFAC SDN list; production would integrate ComplyAdvantage or similar)

These are engineering work, not architectural decisions. The architecture supports them all.
