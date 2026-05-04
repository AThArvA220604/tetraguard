# Tetraguard Deployment Playbook

Three deployment phases, each appropriate for a different stage of the company. Pick the one that matches your scale — don't over-engineer.

---

## Phase 1 — Demo / Pilot (cost: ~$80/month)

**Audience:** Internal demos, early design partners, single-tenant pilots up to ~10K transactions/day.

| Component | Service | Why |
|---|---|---|
| Frontend | **Vercel** (free tier OK, Pro $20/mo) | Zero-config Next.js. Edge rendering. Preview deploys per PR. |
| Backend API | **Render** or **Railway** ($7–25/mo) | Container deploys in 2 minutes. Auto-deploy on git push. |
| Postgres | **Neon** or **Supabase** (free tier) | Serverless Postgres. Branching for previews. |
| Redis | **Upstash** (free tier) | Pay-per-request, no idle cost. |
| Kafka | **Skip** — use BullMQ on Redis | Kafka is overkill at this scale; BullMQ handles tx ingestion. |
| Object storage | **Cloudflare R2** ($0 egress) | KYC documents, audit exports. |
| Observability | **Vercel Analytics + Logtail** | Built-in for Vercel; Logtail for backend. |
| Error tracking | **Sentry** (free tier) | Frontend + backend in one project. |

**Setup steps:**

```bash
# 1. Frontend
vercel link
vercel env add JWT_SECRET           # 32+ random chars, generated once
vercel env add NEXT_PUBLIC_API_BASE_URL  # https://api.yourdomain.com/v1
vercel env add OPENAI_API_KEY       # for SentinelX chat
git push origin main                # auto-deploys

# 2. Database
# Sign up Neon → create project → copy DATABASE_URL
psql "$DATABASE_URL" < backend/prisma/migrations/partitions.sql

# 3. Backend
# In Render dashboard:
#   - New Web Service from your repo, root = ./backend
#   - Build: npm ci && npm run build
#   - Start: node dist/main.js
#   - Health check path: /v1/health
#   - Env: DATABASE_URL, REDIS_URL, JWT_SECRET, CORS_ORIGIN

# 4. Run migrations on first deploy
npx prisma migrate deploy
```

**Limits at this phase:** ~50 concurrent users, ~50K transactions/day before you start hitting Postgres connection limits or Render's CPU. That's enough for any pilot.

---

## Phase 2 — Production (cost: ~$2,000–5,000/month)

**Audience:** First paying customers, multi-tenant, processing real bank data.

```
                                 ┌──────────────────────┐
                                 │   CloudFront + WAF   │
                                 │   (DDoS, bot mgmt)   │
                                 └──────────┬───────────┘
                                            │
                          ┌─────────────────┴─────────────────┐
                          ▼                                   ▼
             ┌────────────────────────┐         ┌────────────────────────┐
             │  Vercel (frontend)     │         │   ALB → ECS Fargate    │
             │  app.tetraguard.com    │         │   api.tetraguard.com   │
             └────────────────────────┘         └───────────┬────────────┘
                                                            │
                          ┌──────────────────┬──────────────┼──────────────┐
                          ▼                  ▼              ▼              ▼
                ┌──────────────────┐  ┌────────────┐  ┌──────────┐  ┌──────────┐
                │ RDS Postgres     │  │ ElastiCache│  │   MSK    │  │ S3 + KMS │
                │ Multi-AZ         │  │ Redis      │  │  Kafka   │  │ KYC docs │
                │ Read replicas x2 │  │ Cluster    │  │  3 brkrs │  │          │
                └──────────────────┘  └────────────┘  └──────────┘  └──────────┘
```

| Component | Service | Sizing | Cost/mo |
|---|---|---|---|
| Frontend | Vercel Pro | unlimited | $20 |
| API | ECS Fargate | 4 tasks × 1 vCPU / 2 GB | ~$200 |
| Postgres | RDS db.r6g.large Multi-AZ | 2 vCPU / 16 GB / 200GB gp3 | ~$450 |
| Read replicas | RDS db.r6g.large × 2 | for analytics queries | ~$450 |
| Redis | ElastiCache cache.r7g.large | 2 vCPU / 13 GB cluster | ~$200 |
| Kafka | MSK Serverless | 3 brokers, ~10 MB/s | ~$700 |
| Storage | S3 + CloudFront | KYC docs, audit exports | ~$50 |
| Monitoring | Datadog / Grafana Cloud | APM + logs + metrics | ~$300 |
| WAF + secrets | CloudFront WAF, Secrets Manager | | ~$100 |

**The non-obvious things you'll get bit by:**

1. **Connection pooling.** RDS Postgres has a hard connection cap (~80 for db.r6g.large with default config). Without PgBouncer, ECS will exhaust the pool when it scales up. Run **PgBouncer as a sidecar** or use **RDS Proxy**. The latter is $0.015/vCPU-hour but worth every cent.
2. **Audit log volume.** At 100K transactions/day with multi-row audit per mutation, you'll write 1–5 million audit rows per day. Without partitioning + a regular `DETACH PARTITION` to S3 archival job, the table will exceed 100GB in a quarter.
3. **Sanctions list refresh.** OFAC SDN updates daily. Have a scheduled ECS task that pulls the latest list and refreshes the Redis cache; never query OFAC directly per request.

**SOC 2 prep checklist** (start before you have customers, not after):
- [ ] All AWS access via SSO + MFA enforced
- [ ] CloudTrail enabled, logs in immutable S3 bucket
- [ ] All secrets in Secrets Manager with KMS rotation
- [ ] Audit log table actually unable to be UPDATEd or DELETEd (verify the GRANT)
- [ ] Quarterly DR test: restore from RDS snapshot in different AZ
- [ ] Annual penetration test (~$15K)
- [ ] Vanta or Drata for evidence collection

---

## Phase 3 — Scale (cost: $10K+/month)

**Audience:** Tier 1 banks, processing 100M+ transactions/day, multi-region.

Replace ECS Fargate with **EKS + Karpenter** for finer-grained autoscaling. Replace RDS with **Aurora Postgres** for read scaling and faster failover. Add **read replicas in 2 additional regions** for cross-region DR. Move Redis to **ElastiCache Global Datastore**. Add **Schema Registry** to MSK for Kafka contract enforcement.

At this phase you also need:
- A dedicated **data engineering team** owning the streaming pipeline
- **Feature store** (Feast or Tecton) for ML feature serving
- **Model serving** layer (BentoML, Seldon, or AWS SageMaker endpoints) replacing the current synchronous risk scorer
- **Real-time analytics** layer (Druid, Pinot, or ClickHouse) for the dashboard's heatmap and aggregations — Postgres won't keep up at 100M tx/day

---

## Required environment variables

### Frontend (`tetraguard/.env.local`)
```
JWT_SECRET=                      # 32+ random chars; same value as backend
NEXT_PUBLIC_API_BASE_URL=        # https://api.tetraguard.com/v1
NEXT_PUBLIC_USE_MOCK_DATA=false  # production = false
OPENAI_API_KEY=                  # only for SentinelX chat; can be omitted
```

### Backend (`backend/.env`)
```
DATABASE_URL=                    # postgresql://...
REDIS_URL=                       # redis://...
KAFKA_BROKERS=                   # comma-separated host:port list
JWT_SECRET=                      # 32+ random chars; same value as frontend
CORS_ORIGIN=                     # https://app.tetraguard.com
LOG_LEVEL=info                   # debug for dev, info for prod
PORT=4000
```

### CI/CD secrets (GitHub Actions)
```
VERCEL_TOKEN
AWS_ROLE_TO_ASSUME              # OIDC, not access keys
SENTRY_AUTH_TOKEN
DATADOG_API_KEY
```

---

## Rollback procedure

1. **Frontend:** Vercel keeps every deploy. Promote the previous deployment from the dashboard. Rollback time: 30 seconds.
2. **Backend:** ECS task definitions are versioned. `aws ecs update-service --task-definition tetraguard-api:N-1`. Rollback time: 2–3 minutes.
3. **Database migrations:** Always write **expand-then-contract** migrations. Add the new column nullable, deploy, backfill, deploy code that uses it, then later drop the old column. Never combine these in one PR.
4. **Audit log:** Never rolls back. The append-only constraint ensures you can always reconstruct what happened.
