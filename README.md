# Tetraguard

An enterprise AML (Anti-Money Laundering) platform for fintechs and banks. Real-time transaction monitoring, customer due diligence, sanctions screening, case investigation, and AI-assisted compliance — built to satisfy FATF, FinCEN BSA, EU AMLD6, MAS, and RBI requirements.

> **Status:** Frontend feature-complete. Backend skeleton + deployment plan ready for Phase 1 stand-up.

---

## What this is

Tetraguard is the kind of platform that costs a bank $2M–$10M/year today (Actimize, ComplyAdvantage, Hummingbird) — re-imagined with:

- **Explainable AI throughout.** Every risk decision shows feature attribution (SHAP-style), counterfactuals, and similar past cases. SentinelX, the conversational analyst, reads investigation context and answers questions grounded in the case at hand.
- **Modern infrastructure.** Next.js 15 App Router + NestJS + Postgres + Kafka. Built for Vercel + AWS.
- **Auditor-grade primitives.** RBAC matrix as code, append-only audit log with JSON diffs, declarative state machines for case lifecycle, server-enforced permissions on every mutation.

This repo contains the production-shaped frontend (12 feature slices, 17 routes, 205 source files) and a skeleton for the backend service.

---

## Quick start

### Frontend only (mock data) — 30 seconds

Everything works because every feature has a mock branch backed by a unified seed dataset.

```bash
git clone <repo> tetraguard
cd tetraguard
npm install
cp .env.example .env.local
# Edit .env.local: set JWT_SECRET to any 32+ character string
npm run dev
```

Open `http://localhost:3000`. Sign in with any of the demo accounts shown on the login page (e.g. `admin@tetraguard.com` / `admin123`).

### Full stack with ML + async pipeline (Docker Compose)

Brings up postgres + redis + the Python ML service + the BullMQ worker + the Next.js web tier.

```bash
cp .env.example .env.local
# (one-time) Train the ML model on the seed data
npm install
npm run ml:export                                # Node: dump SEED → JSON
cd ml-service && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m training.train                         # ~5 sec; writes artifacts/
cd ..

# Start the full stack
docker compose up -d
docker compose logs -f web ml-service worker     # follow startup
```

What you'll see:

- `localhost:3000` — web tier with the topbar showing a green "Live" pulse (SSE connected)
- `localhost:8001/health` — ML service status
- `localhost:8001/model/info` — model version + training metadata
- `localhost:6379` — Redis (BullMQ jobs visible via redis-cli)

The platform stays usable even without training the model — `ml-service` boots in degraded mode, `/score` returns 503, and the orchestrator falls back to rule-only scoring with a flag in the audit trail.

### Hot-reload dev mode

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up
```

Bind-mounts source for `next dev` / `tsx watch` / `uvicorn --reload` across all three Node + Python services.

---

## What's built

### Thirteen feature slices

| Slice | Purpose | Key components |
|---|---|---|
| `dashboard` | Operations overview | KPI grid, risk heatmap, transaction volume, AI insights, critical alerts |
| `alerts` | Investigation queue | Filtered table, severity badges, bulk actions, optimistic mutations |
| `transactions` | Transaction monitoring | Sortable dense table, detail with timeline, flag/block, **Re-evaluate with ML** |
| `cases` | Case management | State machine (6 states), RBAC-gated transitions, SAR filing trail |
| `kyc` | Customer due diligence | Document checklist, PEP/sanctions banners, completion progress |
| `customers` | Per-customer aggregation | Unified view: transactions + alerts + cases + KYC for one entity |
| `sanctions` | Watchlist screening | 6 lists (OFAC/UN/EU/UK/PEP/Adverse Media), fuzzy matching, resolution flow |
| `sentinel-ai` | AI insights & chat | SHAP attribution, counterfactuals, similar cases, **tool-calling chat** |
| `risk-scoring` | Model performance | 8 metrics, drift detection, feature importance, confusion matrix |
| `network-analysis` | Entity graph | Custom force-directed SVG, node/edge styling, hover + selection |
| `audit-logs` | Immutable trail | JSON diff per entry, append-only banner, entity filters |
| `settings` | Org & access mgmt | Org settings, members, RBAC matrix, API keys |
| `auth` | Identity | bcryptjs hashing, jose JWT, SSR guard, demo accounts |

### Microservice topology

```
                                              ┌──────────────────────┐
                                              │  Python ML service   │
                                              │  Isolation Forest    │
                                              │  + per-feature       │  port 8001
                                              │  contributions       │
                                              └──────────▲───────────┘
                                                         │ HTTP
                                                         │
                  ┌─────────────────────┐                │
                  │  BullMQ worker      │ async pipeline │
                  │  (scripts/worker.ts)├────────────────┘
                  └─────────▲───────────┘
                            │ jobs
                  ┌─────────▼───────────┐                ┌────────────┐
                  │  Redis              │  ◄─────────────│  Web tier  │
                  │  + BullMQ           │     enqueue    │  Next.js   │
                  │  + event bus pubsub │                │  port 3000 │
                  └─────────────────────┘                └─────▲──────┘
                                                               │ SSE
                                                               │
                                                         ┌─────┴──────┐
                                                         │  Browser   │
                                                         └────────────┘
```

### Architecture you can review

- **Feature-sliced.** Every domain lives in `features/<name>/{types,services,hooks,store,components,index.ts}`. Cross-feature imports go only through public barrels — verified by an import-resolution check that runs over all 220+ files.
- **Mock-or-real services.** Every API call branches on `isMock()`. Same interface, swap one env flag.
- **Single-source-of-truth seed.** `lib/seed/` is the canonical dataset; every feature reads from it. Mutations cascade through `lib/seed/actions.ts` so flagging a tx creates an alert, writes audit, updates the dashboard.
- **Two-model risk scoring.** Rule engine (`lib/aml/rule-engine.ts`, 8 weighted rules) + Isolation Forest ML (`ml-service/`) → blended via `lib/ml/blend.ts` with documented strategy.
- **Real-time updates.** Server-Sent Events stream pushes mutations from server to all connected clients; one EventSource per tab, fan-out via Zustand store.
- **Graceful ML degradation.** Circuit breaker on the ML client. When the Python service is down, orchestrator falls back to rule-only scoring with audit flag — no user-facing error.
- **Token-driven design.** All risk colors come from `lib/risk.ts` `RISK_TOKENS[band]`. No hardcoded reds anywhere in components.
- **Declarative RBAC.** `<Can perm="cases.escalate">` in the UI; `@RequirePermissions("cases.escalate")` on the backend. Both pull from a shared matrix.
- **Declarative state machines.** Case transitions defined as a matrix — frontend gates buttons, backend enforces transitions, both reference the same source.

---

## Project layout

```
tetraguard/
├── app/                          Next.js App Router routes
│   ├── (auth)/login/             Pre-auth shell
│   ├── (platform)/               Authenticated routes (server-side guarded)
│   │   ├── dashboard/
│   │   ├── alerts/
│   │   ├── ...                   13 modules (incl. customer profile)
│   └── api/                      Internal API routes (auth, chat, events SSE, rescore)
├── features/                     Feature slices — the meat of the frontend
│   └── <name>/
│       ├── types/
│       ├── services/             Mock + real branches
│       ├── hooks/                useQuery / useMutation wrappers
│       ├── store/                Zustand workbench state
│       ├── components/
│       └── index.ts              Public barrel
├── components/                   Cross-feature primitives (AppShell, ui/, states/, branding/)
├── lib/
│   ├── aml/rule-engine.ts        8 weighted AML rules with explainable hits
│   ├── seed/                     Canonical mock dataset + cascading mutations
│   ├── ml/                       Orchestrator: rule + ML score blending
│   ├── queue/                    BullMQ wiring (queue + worker)
│   ├── realtime/                 Event bus (in-memory or Redis pub/sub)
│   ├── query/invalidation.ts     Centralized TanStack Query invalidation map
│   └── ...                       auth, format, risk tokens, api client
├── hooks/use-realtime-updates.ts Client-side SSE subscription + cache bridge
├── stores/                       Global Zustand stores (auth, ui, realtime)
├── providers/                    React context (theme, query, providers)
├── types/                        Domain types (single source for the frontend)
├── config/                       Static config (sidebar nav, etc.)
├── ml-service/                   Python FastAPI: Isolation Forest + features
│   ├── app/main.py               FastAPI app
│   ├── app/scoring/              Feature engineering + scorer
│   ├── training/train.py         Offline trainer
│   └── tests/                    Pytest suite
├── scripts/worker.ts             BullMQ worker entry point (separate process)
├── backend/                      NestJS API skeleton + Prisma schema
├── docker/                       Per-service Dockerfiles
├── docs/                         DEPLOYMENT.md, ROADMAP.md, DEMO.md
├── docker-compose.yml            Local full stack (5 services)
└── docker-compose.dev.yml        Hot-reload override
```

---

## Demo accounts

The login page has a 4-up grid of click-to-fill credentials.

| Email | Password | Role | What they can do |
|---|---|---|---|
| `admin@tetraguard.com` | `admin123` | Admin | Everything |
| `mlro@tetraguard.com` | `mlro1234` | MLRO | File SAR, close cases, manage users |
| `investigator@tetraguard.com` | `invest123` | Investigator | Open cases, escalate, transition |
| `analyst@tetraguard.com` | `analyst1` | Analyst | View only |

The RBAC matrix that determines all of this lives in `lib/auth/rbac.ts` and is rendered as a table on `/settings → Roles`.

---

## Building on it

### Add a new module
1. Create `features/<name>/` with the 6 standard sub-folders.
2. Mirror types in `types/domain.ts` if they're shared.
3. Add the route in `app/(platform)/<name>/page.tsx` — keep it under 30 lines, just compose feature components.
4. Add the nav entry in `config/nav.ts`.
5. Add permissions in `lib/auth/rbac.ts` for any new actions.
6. Done.

### Wire up a real backend for a module
1. Set `NEXT_PUBLIC_USE_MOCK_API=false`.
2. Set `NEXT_PUBLIC_API_URL` to point at your NestJS API.
3. The Axios client in `lib/api/client.ts` auto-attaches the JWT cookie + `X-Request-Id`.
4. The mock branch in your service is dead code; you can leave it or delete it.

### Add a permission
Edit `lib/auth/rbac.ts`. The `RolesTab` settings UI updates automatically because it reads the same matrix.

---

## Tech choices

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js 15 App Router | RSC where it helps, client islands where it matters |
| Styling | Tailwind + CSS variables | Token-driven, theme-aware, zero runtime |
| Components | shadcn/ui (29 primitives) | Owned code, no vendor lock-in |
| Server state | TanStack Query | Best-in-class cache + mutations + suspense |
| Client state | Zustand | Simpler than Redux for the workbench filter shapes |
| Forms | React Hook Form + zod | Type-safe, performant, composable |
| Charts | Recharts | Composable, theme-able via CSS vars |
| Animation | Framer Motion | Used sparingly, only where motion adds meaning |
| AI | Vercel AI SDK + OpenAI | Streaming, tool-calling, swappable provider |
| Auth | bcryptjs + jose JWT | Edge-runtime safe, no auth-vendor dependency |
| Backend | NestJS + Prisma + Postgres | TypeScript end-to-end, mature ecosystem |
| Streaming | Kafka (KafkaJS client) | Bank scale; BullMQ for Phase 1 |
| Deployment | Vercel + AWS ECS | Vercel for frontend DX, AWS for compliance posture |

---

## What's intentionally not in the repo

- A built backend (only the skeleton + plan)
- Real model weights (the `SentinelX` is mocked; production would use BentoML or SageMaker endpoints)
- Vendor integrations (Plaid, Persona, ComplyAdvantage, FinCEN E-Filing) — all stubbed
- A mobile app (the web app works on mobile; native is a Q4+ decision)

The `ROADMAP.md` documents the order these get built in.

---

## Contributing

1. Open a draft PR early; CI typechecks on every push.
2. Keep features in their slice — no cross-feature imports outside the public barrel.
3. Pages must stay thin (<50 lines). Move logic into the feature slice.
4. Every list view needs all three of: empty, error, and skeleton states.
5. Every mutation needs a toast.
6. New permissions go in `lib/auth/rbac.ts` and `backend/src/common/guards/permissions.guard.ts` — keep both in sync.

---

## License

Proprietary. Built by Atharva Patel as a portfolio demonstration of production-grade fintech architecture.
