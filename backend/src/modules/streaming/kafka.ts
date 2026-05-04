/**
 * Tetraguard transaction streaming pipeline.
 *
 *   [Bank core / payment rails]
 *           │ HTTP POST /v1/ingest/tx
 *           ▼
 *      tx.raw  (partitioned by customerId)
 *           │
 *           ├──▶ enrichment-consumer ──▶ tx.enriched
 *           │       (geo, FX, customer profile join, sanctions cache)
 *           │
 *           ├──▶ rule-engine-consumer ──▶ alerts.generated
 *           │       (deterministic AML rules — velocity, structuring, threshold)
 *           │
 *           ├──▶ ml-scorer-consumer ──▶ risk.scored
 *           │       (gRPC call to model server, e.g. BentoML / Seldon)
 *           │
 *           └──▶ archive-consumer ──▶ S3 / data lake (for ML retraining)
 *
 * Topic config recommendations:
 *   tx.raw                 partitions=24, replication=3, retention=7d
 *   tx.enriched            partitions=24, replication=3, retention=7d
 *   alerts.generated       partitions=12, replication=3, retention=30d
 *   risk.scored            partitions=24, replication=3, retention=14d
 *
 * Why these numbers: 24 partitions allow up to 24 parallel consumers per group
 * for the ~10K tx/sec target. Replication 3 = standard MSK / Confluent.
 */

import { Kafka, type Consumer, type EachMessagePayload, type Producer } from "kafkajs";

export const TOPICS = {
  TX_RAW: "tx.raw",
  TX_ENRICHED: "tx.enriched",
  ALERTS_GENERATED: "alerts.generated",
  RISK_SCORED: "risk.scored",
} as const;

export class TetraguardKafka {
  private kafka: Kafka;
  private producer: Producer | null = null;

  constructor(brokers: string[], clientId = "tetraguard-api") {
    this.kafka = new Kafka({ clientId, brokers, retry: { retries: 8 } });
  }

  async getProducer(): Promise<Producer> {
    if (this.producer) return this.producer;
    this.producer = this.kafka.producer({ idempotent: true });
    await this.producer.connect();
    return this.producer;
  }

  /** Emit a transaction onto tx.raw, keyed by customerId for ordering. */
  async emitTxRaw(tx: { id: string; customerId: string; [k: string]: unknown }) {
    const producer = await this.getProducer();
    await producer.send({
      topic: TOPICS.TX_RAW,
      messages: [{ key: tx.customerId, value: JSON.stringify(tx) }],
    });
  }

  consumer(groupId: string): Consumer {
    return this.kafka.consumer({
      groupId,
      sessionTimeout: 30_000,
      heartbeatInterval: 10_000,
    });
  }
}

/**
 * Skeleton: enrichment consumer.
 * In production this would be a separate microservice deployed independently
 * so the API and pipeline scale on different curves.
 */
export async function runEnrichmentConsumer(kafka: TetraguardKafka) {
  const consumer = kafka.consumer("enrichment-v1");
  const producer = await kafka.getProducer();
  await consumer.connect();
  await consumer.subscribe({ topic: TOPICS.TX_RAW, fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ message }: EachMessagePayload) => {
      const raw = JSON.parse(message.value!.toString());
      // 1. Look up customer profile (Redis cache → DB fallback)
      // 2. FX-normalize amount to USD
      // 3. Tag origin/destination with FATF jurisdiction risk
      // 4. Check sanctions cache for counterparty
      const enriched = {
        ...raw,
        amountUsd: raw.amount,           // FX lookup placeholder
        jurisdictionRisk: 0,             // FATF lookup placeholder
        sanctionsHit: false,             // Cache check placeholder
        enrichedAt: new Date().toISOString(),
      };

      await producer.send({
        topic: TOPICS.TX_ENRICHED,
        messages: [{ key: enriched.customerId, value: JSON.stringify(enriched) }],
      });
    },
  });
}

/**
 * Skeleton: rule engine consumer.
 * Stateful — needs to track per-customer windows for structuring/velocity rules.
 * Use Kafka Streams or RisingWave/Materialize for the windowed aggregations
 * if rules get complex; this in-process version works up to ~50K tx/sec.
 */
export async function runRuleEngineConsumer(kafka: TetraguardKafka) {
  const consumer = kafka.consumer("rule-engine-v1");
  const producer = await kafka.getProducer();
  await consumer.connect();
  await consumer.subscribe({ topic: TOPICS.TX_ENRICHED, fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ message }: EachMessagePayload) => {
      const tx = JSON.parse(message.value!.toString());
      const triggeredAlerts = evaluateRules(tx);
      for (const alert of triggeredAlerts) {
        await producer.send({
          topic: TOPICS.ALERTS_GENERATED,
          messages: [{ key: alert.customerId, value: JSON.stringify(alert) }],
        });
      }
    },
  });
}

function evaluateRules(_tx: unknown): Array<{ customerId: string; ruleId: string; severity: string }> {
  // Real implementation: loaded rules from DB, hot-reloaded on rule.update events
  return [];
}
