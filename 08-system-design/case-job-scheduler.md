# Case study: distributed job scheduler

**Level:** SDE-2 / SDE-3
**Home:** [System Design](08-system-design/README.md)
**Uses:** [Messaging and streaming](08-system-design/messaging-and-streaming.md) | [Distributed systems theory](08-system-design/distributed-systems-theory.md) | [Databases and scaling](08-system-design/databases-and-scaling.md)

A scheduler runs tasks at a time or on a cron schedule (send reports, expire holds, clean data, retry payments). The hard parts are **running each job exactly once** across many servers and **not losing jobs** when a server dies. This is the problem behind `@Scheduled` in a cluster, Quartz, and tools like Airflow.

---

## 1. Requirements
**Functional**
- Create, update, cancel jobs: one-off (run at T) and recurring (cron).
- Each job has a payload or a target (HTTP call, queue message, class name).
- Retry on failure with backoff and a max attempts limit.
- View status and history.

**Non-functional**
- At least once execution, with idempotent handlers so effectively once.
- No job lost if a node dies. No job run twice by two nodes at the same time.
- Low scheduling delay (for example under 1 second of the due time).
- Scale: for example 10 million scheduled jobs, 5,000 executions per second at peak.

Clarify: precision needed (seconds?), job duration (seconds or hours?), ordering, priorities, multi-tenant fairness.

## 2. Core design
```text
API --> Job store (DB) <-- Scheduler (finds due jobs) --> Queue --> Workers (execute) --> Result/status back to DB
```
1. **Job store:** table of jobs with `next_run_at`, `status`, `payload`, `cron`, `attempts`.
2. **Scheduler (the "clock"):** repeatedly claims jobs that are due and pushes them to a queue.
3. **Workers:** consume the queue, run the job, report the result, schedule the next run for recurring jobs.

Separating "decide it is due" from "execute" lets you scale workers independently and absorb bursts in the queue.

## 3. Data model
```sql
CREATE TABLE job (
  id            BIGINT PRIMARY KEY,
  tenant_id     BIGINT,
  type          VARCHAR(64),
  payload       JSON,
  cron_expr     VARCHAR(64) NULL,        -- null for one-off
  next_run_at   TIMESTAMP,
  status        VARCHAR(16),             -- SCHEDULED, CLAIMED, RUNNING, DONE, FAILED, CANCELLED
  attempts      INT DEFAULT 0,
  max_attempts  INT DEFAULT 5,
  lease_until   TIMESTAMP NULL,          -- claim expiry
  claimed_by    VARCHAR(64) NULL,
  version       BIGINT
);
CREATE INDEX idx_job_due ON job (status, next_run_at);
```
The `(status, next_run_at)` index makes "find due jobs" a range scan.

## 4. Claiming due jobs safely (the key problem)
Many scheduler instances run for availability. They must not pick the same job.
```sql
-- each instance, every second or so
UPDATE job
   SET status = 'CLAIMED', claimed_by = :me, lease_until = now() + interval '60 seconds'
 WHERE id IN (
       SELECT id FROM job
        WHERE status = 'SCHEDULED' AND next_run_at <= now()
        ORDER BY next_run_at
        LIMIT 100
        FOR UPDATE SKIP LOCKED)      -- other instances skip rows already locked
RETURNING *;
```
`FOR UPDATE SKIP LOCKED` (PostgreSQL, MySQL 8) lets competing schedulers take different batches without blocking. Then publish the claimed jobs to the queue.

Alternatives:
- **Leader election** (ZooKeeper, etcd, Redis lock, or DB lock): one active scheduler. Simple but the leader is a throughput limit and failover takes seconds.
- **Partitioned scheduling:** hash `job_id` into N partitions, each scheduler owns some partitions. Scales out.
- **Timing wheel / delay queue in memory** per partition, backed by the DB, for sub-second precision and high volume. Redis sorted set (`ZADD` score = run time, `ZRANGEBYSCORE` to fetch due) is a common fast layer.

## 5. Failure handling
- **Worker crashes mid-job:** the claim has a `lease_until`. A reaper process re-queues jobs where `status IN (CLAIMED, RUNNING) AND lease_until < now()`. Long jobs **extend the lease** with a heartbeat.
- **Duplicate execution** can still happen (worker finished but crashed before reporting). So handlers must be **idempotent**: use a job execution id as a dedupe key, unique constraints, or "upsert" operations.
- **Failures:** retry with exponential backoff and jitter, then move to a **dead-letter** state and alert. Distinguish retryable errors (timeout) from permanent ones (validation).
- **Poison jobs** that always crash workers: limit attempts, isolate by timeout and memory limits.
- **Clock skew:** compare times using the DB clock, not each node's clock.
- **Misfires:** the scheduler was down for 10 minutes. Policy per job: run once now, run all missed, or skip.

## 6. Recurring jobs
After a run completes (or starts), compute the next time from the cron expression and update `next_run_at` in the **same transaction** as marking the run done. Decide whether the interval is "fixed rate" (every 5 minutes on the clock) or "fixed delay" (5 minutes after the last run ends). Don't create all future runs up front.

## 7. Scaling
- Shard the job table by `tenant_id` or `job_id`. Partition by time for history.
- Keep history (runs) in a separate table or object store, and prune.
- Queue per priority (high, normal, low) so a flood of low priority jobs doesn't delay urgent ones.
- Per-tenant concurrency limits and rate limits for fairness (noisy neighbour).
- Batch claim and batch publish to reduce DB round trips.

## 8. Observability
Metrics: scheduling lag (now minus `next_run_at` at claim time), queue depth, job duration, success and failure rate, retries, jobs in DLQ, lease expirations. Alert on lag growth and stuck jobs.

## 9. In Spring terms
- `@Scheduled` runs on **every** instance. Add **ShedLock** (a DB or Redis lock per task name) so only one instance runs a given task.
- Quartz with a JDBC job store gives clustered, persistent scheduling with misfire handling.
- For workflows with dependencies and retries, use Airflow, Temporal or AWS Step Functions rather than building your own.

## 10. Interview answers
**Q: How do you make sure a job runs once?**
You can't guarantee exactly once, you get at-least-once. Claim jobs with `SKIP LOCKED` or leader election, use leases to recover from crashes, and make handlers idempotent.

**Q: What if the scheduler node dies?**
Other instances take over. Claims have leases, so abandoned jobs return to the pool when the lease expires.

**Q: How do you scale to millions of jobs?**
Partition jobs, index by due time, batch claim, queue between scheduler and workers, scale workers horizontally, and keep a fast in-memory or Redis layer for the next few minutes of jobs.

**Q: Cron job in a multi-instance Spring app runs 3 times. Fix?**
ShedLock or a DB lock, or move scheduling out to one dedicated scheduler service.
