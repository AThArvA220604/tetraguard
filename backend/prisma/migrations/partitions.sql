-- Partition setup for high-volume tables.
-- Run AFTER the initial Prisma migration creates the parent tables.
-- In production, use pg_partman to auto-create monthly partitions.

-- ============== transactions ==============
-- Drop the parent created by Prisma and recreate as partitioned.
-- (In a fresh DB, do this BEFORE Prisma runs the create.)

DROP TABLE IF EXISTS transactions CASCADE;

CREATE TABLE transactions (
  id                    UUID NOT NULL DEFAULT gen_random_uuid(),
  "customerId"          UUID NOT NULL,
  "counterpartyId"      UUID,
  "counterpartyName"    TEXT,
  amount                NUMERIC(18, 2) NOT NULL,
  currency              CHAR(3) NOT NULL,
  "amountUsd"           NUMERIC(18, 2) NOT NULL,
  channel               TEXT NOT NULL,
  type                  TEXT NOT NULL,
  status                TEXT NOT NULL DEFAULT 'cleared',
  "riskScore"           NUMERIC(5, 2) NOT NULL DEFAULT 0,
  "occurredAt"          TIMESTAMPTZ NOT NULL,
  "originCountry"       CHAR(2),
  "destinationCountry"  CHAR(2),
  "flaggedReason"       TEXT,
  "rawPayload"          JSONB NOT NULL DEFAULT '{}',
  "createdAt"           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, "occurredAt")
) PARTITION BY RANGE ("occurredAt");

CREATE INDEX idx_tx_customer_time
  ON transactions ("customerId", "occurredAt" DESC);

CREATE INDEX idx_tx_status_time
  ON transactions (status, "occurredAt" DESC);

-- Default partition catches anything that doesn't match a monthly partition
-- (data drift, backfills). Should be rotated empty during normal operation.
CREATE TABLE transactions_default PARTITION OF transactions DEFAULT;

-- Monthly partitions for the current and next month — automate this with pg_partman.
-- Example for 2026-04:
CREATE TABLE transactions_2026_04 PARTITION OF transactions
  FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');

CREATE TABLE transactions_2026_05 PARTITION OF transactions
  FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');


-- ============== audit_log ==============
DROP TABLE IF EXISTS audit_log CASCADE;

CREATE TABLE audit_log (
  id           BIGSERIAL,
  "occurredAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "actorId"    UUID NOT NULL,
  "actorRole"  TEXT NOT NULL,
  action       TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId"   TEXT NOT NULL,
  before       JSONB,
  after        JSONB,
  "requestId"  UUID,
  ip           INET,
  PRIMARY KEY (id, "occurredAt")
) PARTITION BY RANGE ("occurredAt");

CREATE INDEX idx_audit_entity
  ON audit_log ("entityType", "entityId", "occurredAt" DESC);

CREATE INDEX idx_audit_actor
  ON audit_log ("actorId", "occurredAt" DESC);

CREATE TABLE audit_log_2026_04 PARTITION OF audit_log
  FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');

CREATE TABLE audit_log_2026_05 PARTITION OF audit_log
  FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');

-- ============== Append-only enforcement ==============
-- Audit log is INSERT-only. Lock down UPDATE/DELETE at the DB level.
REVOKE UPDATE, DELETE ON audit_log FROM PUBLIC;

-- The application's DB role gets only INSERT + SELECT on audit_log.
-- Schema migrations run as a separate, more privileged role.
