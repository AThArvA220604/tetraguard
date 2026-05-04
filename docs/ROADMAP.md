# Tetraguard Roadmap

What's shipped, what's next, and what we're deliberately *not* building.

---

## Q1 2026 — Foundation ✅ Shipped

The platform you see today.

- Feature-sliced architecture (12 modules)
- Real auth with bcryptjs + JWT (in-memory user store, swap-ready for Postgres)
- Mock-or-real data layer — every service has identical interfaces in both modes
- Light + dark theme via semantic CSS tokens
- 17 production routes, no page over 50 lines
- SentinelX explainability view (SHAP-style attribution + counterfactuals + similar cases)
- Sanctions screening with 6 lists (OFAC SDN, UN, EU FSL, UK HMT, PEP, Adverse Media)
- Audit log with JSON diff inspector and append-only banner
- Network analysis with custom force-directed graph (no external deps)
- Settings with full RBAC matrix view

---

## Q2 2026 — Backend & First Customer

Make the platform real for one paying customer.

### Backend
- [ ] NestJS API stood up on Render (Phase 1 deployment)
- [ ] All 5 mock-or-real services switched over: alerts, cases, kyc, transactions, audit
- [ ] Postgres migrations + monthly partitioning for `transactions` and `audit_log`
- [ ] Server-side enforcement of all RBAC permissions (matrix mirrored in NestJS guards)
- [ ] OpenAPI / Swagger docs auto-generated from controllers
- [ ] First end-to-end test: login → file SAR → audit log shows the trail

### Streaming pipeline
- [ ] Single-node Kafka in Phase 1 (BullMQ as the actual ingestion queue)
- [ ] Enrichment consumer: customer profile join + FX normalization + jurisdiction tagging
- [ ] Rule engine: 6 deterministic rules (structuring, velocity, threshold, off-hours, corridor novelty, round-trip)
- [ ] Alerts persisted to Postgres + emitted to frontend via SSE

### Customer onboarding
- [ ] Pilot agreement template + DPA
- [ ] Tenant isolation (org-scoped queries enforced at the Prisma middleware level)
- [ ] Customer-specific risk threshold configuration
- [ ] First production deploy with one design-partner bank

---

## Q3 2026 — Compliance & Scale

Get audited. Add the integrations big banks expect.

### Compliance
- [ ] SOC 2 Type II audit kickoff (Vanta + auditor)
- [ ] Penetration test (Cobalt or NCC Group)
- [ ] GDPR / DPDP / CCPA data subject request workflows
- [ ] PII tokenization for cross-border data movement
- [ ] Right-to-erasure handling (the audit log is exempt; document why)

### Integrations
- [ ] Plaid + Modern Treasury for transaction ingestion
- [ ] Persona / Onfido for KYC document verification
- [ ] ComplyAdvantage for sanctions/PEP/adverse media (replace mock screening)
- [ ] FinCEN BSA E-Filing direct integration for SAR submission
- [ ] Slack + email notifications for high-severity alerts

### Performance
- [ ] PgBouncer or RDS Proxy in front of Postgres
- [ ] ClickHouse for the dashboard heatmap and aggregations (Postgres can't keep up past ~50M tx)
- [ ] Move ECS Fargate → ECS on EC2 with reserved capacity (~40% cost saving)

---

## Q4 2026 — AI Maturity

The differentiator becomes harder for competitors to copy.

### SentinelX
- [ ] Real model serving (BentoML or SageMaker endpoint) replacing the mock scorer
- [ ] Online feature store (Feast on Redis)
- [ ] Per-customer model adaptation (transfer learning from base model)
- [ ] Model card + bias audit page that auditors can read in under 5 minutes
- [ ] Tool-calling chat: SentinelX can `searchTransactions`, `lookupCustomer`, `runRiskQuery` against the live database (RBAC-aware)
- [ ] Voice interface for mobile case review

### Network analysis
- [ ] Real graph database (Neo4j or Memgraph) backing the network view
- [ ] Community detection + Louvain clustering surfaced in UI
- [ ] Temporal graph: see how the network evolved over time

### Workflow
- [ ] SAR draft generator (LLM + template)
- [ ] Case auto-assignment based on workload + expertise tags
- [ ] Custom rule builder UI (no-code rule editing for compliance teams)

---

## What we are deliberately NOT building (and why)

These are tempting but wrong calls for the current stage.

**Multi-cloud from day one.** AWS-only is fine for the first 3 years. Multi-cloud doubles ops cost for marginal customer benefit.

**Custom design system.** We use shadcn/ui + Tailwind tokens. Building a from-scratch design system before product-market fit is a classic platform-team trap.

**Microservices.** The NestJS API is a single deployable. We'll extract services only when a clear bounded context emerges (likely the streaming pipeline first, then the ML scorer). Premature microservices will cost us 6 engineering months.

**GraphQL.** REST is fine. The frontend has 12 features and ~30 endpoints; a typed REST contract via OpenAPI gives us 90% of GraphQL's benefit with 10% of the operational burden.

**Building our own LLM.** SentinelX uses GPT-4o for the conversational interface. The risk scoring is a custom XGBoost model — that's where domain expertise matters. The conversational layer doesn't need to be ours.

**A mobile app.** The web app works on mobile. Native apps make sense after we have 100+ paying customers asking for them.

**Marketplace / app store / partner ecosystem.** Tempting, but premature until our core platform is sticky. Plan revisit: 2027.
