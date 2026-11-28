# Reliability and security

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Related:** [Microservices](08-system-design/microservices-architecture.md) · [Rate limiter case](08-system-design/case-rate-limiter.md) · [Spring security](05-spring-boot/interview/security.md)

---

## 1. Designing for failure

Assume every component fails: disks, nodes, zones, dependencies, deployments, people. Reliability work is the habit of asking "what happens when this fails?" for each box in your diagram, then removing single points of failure (SPOF) and limiting the blast radius.

Checklist per component: is it replicated, how long does failover take, what does the user see meanwhile, how do we know (alert), how do we recover (runbook or automation).

## 2. Rate limiting

Protects services from abuse, bugs and overload, and enforces fair use and quotas.

### Algorithms

| Algorithm | Idea | Pros | Cons |
|-----------|------|------|------|
| Fixed window counter | Count per time window (per minute) | Very simple, cheap | Burst at window edges (2x limit across the boundary) |
| Sliding window log | Store timestamps of requests, count within the last N seconds | Accurate | Memory heavy |
| Sliding window counter | Weighted sum of current and previous window counts | Good accuracy, small memory | Approximation |
| Token bucket | Bucket refills at rate r up to capacity b. Each request takes a token | Allows bursts, smooth average, widely used | Two parameters to tune |
| Leaky bucket | Requests enter a queue and drain at a constant rate | Smooth output | Bursts queue or drop, adds latency |

Distributed implementation: keep counters in Redis. Use an atomic Lua script so check and decrement are one step.

```text
-- token bucket in Redis Lua (sketch)
local tokens, ts = unpack(redis.call('HMGET', KEYS[1], 'tokens', 'ts'))
-- refill = (now - ts) * rate; tokens = min(capacity, tokens + refill)
-- if tokens >= 1 then tokens = tokens - 1; allowed = 1 else allowed = 0 end
-- HMSET key tokens ts; EXPIRE key ttl
```

Where to limit: edge or gateway (coarse, per IP or API key), per service (fine, per user and endpoint). Return `429 Too Many Requests` with `Retry-After` and `X-RateLimit-Remaining`. Decide fail-open vs fail-closed if the limiter store is down (usually fail-open for availability, fail-closed for security-critical endpoints). Detailed design: [Rate limiter case study](08-system-design/case-rate-limiter.md).

## 3. Fault tolerance techniques

- **Redundancy:** N+1 instances across availability zones. Multi-AZ database with automatic failover.
- **Timeouts, retries with backoff and jitter, circuit breakers, bulkheads:** see [Microservices](08-system-design/microservices-architecture.md).
- **Idempotency** so retries are safe.
- **Graceful degradation:** keep the core working when non-critical parts fail. Examples: show cached recommendations, hide the "recently viewed" widget, accept orders into a queue while the email service is down.
- **Load shedding:** under overload reject low-priority work early (return 503) rather than slow down everything. Queue length bounds and priority.
- **Backpressure** between tiers.
- **Health checks and automatic restart,** self-healing via Kubernetes.
- **Chaos engineering:** deliberately kill instances or inject latency in a controlled way (Chaos Monkey, Litmus) to verify the design.

## 4. Disaster recovery

- **RPO (Recovery Point Objective):** how much data you can afford to lose (time). Drives backup and replication frequency.
- **RTO (Recovery Time Objective):** how long you can be down. Drives the standby strategy.

| Strategy | RTO | RPO | Cost |
|----------|-----|-----|------|
| Backup and restore | Hours | Hours (last backup) | Low |
| Pilot light (minimal core running in DR region) | Tens of minutes | Minutes | Low to medium |
| Warm standby (scaled-down copy running) | Minutes | Seconds to minutes | Medium |
| Active-active multi-region | Near zero | Near zero | High |

Test restores and failover on a schedule. An untested backup is not a backup. Keep backups in another region and account, encrypted, with retention and immutability against ransomware.

## 5. Multi-region design

Reasons: latency (serve users near them), availability (region failure), data residency laws.

- **Traffic routing:** GeoDNS, anycast or a global load balancer, with health-based failover.
- **Data:** the hardest part. Options: single write region with read replicas elsewhere (simple, cross-region write latency, failover with possible data loss), multi-leader with conflict resolution, or globally consistent databases (Spanner, CockroachDB) with higher write latency, or per-user home region (route a user to the region that owns their data).
- **Cross-region latency:** about 100 to 250 ms, so do not do synchronous cross-region calls on the hot path.
- Keep regions independent (shared-nothing cells) so a bad deploy does not take down all of them. Roll out region by region.

## 6. Authentication and authorisation at scale

- **AuthN** (who are you) vs **AuthZ** (what can you do).
- **Sessions vs tokens:** server sessions in Redis can be revoked instantly but need a shared store. **JWT** is self-contained and verifiable by any service without a lookup, but hard to revoke before expiry. Use short access tokens (5 to 15 min) plus refresh tokens (stored server side, rotated, revocable).
- **OAuth2:** delegated authorisation. Authorization Code with PKCE for apps and SPAs, Client Credentials for service-to-service. **OIDC** adds an ID token for login. Gateway validates tokens, services check scopes and roles.
- **mTLS:** both sides present certificates, so services authenticate each other. Issue short-lived certs automatically (service mesh, SPIFFE).
- **Authorisation models:** RBAC (roles), ABAC (attributes and policies), ReBAC (relationships, like Google Zanzibar). Always check **object-level** access (does this user own order 42?), not only roles. Broken object level authorisation is the most common API flaw.
- Store passwords with bcrypt, scrypt or Argon2, never plain or fast hashes. See [Spring security](05-spring-boot/interview/security.md).

## 7. Data protection and privacy

- Encrypt **in transit** (TLS 1.2+) and **at rest** (disk, DB, backups, KMS-managed keys with rotation).
- Field-level encryption or tokenisation for card numbers and Aadhaar-like identifiers. Do not store CVV. PCI-DSS scope shrinks by using the payment gateway's hosted fields.
- Least privilege for services and people. Secrets in Vault or a cloud secret manager, not in code or env files in git.
- Audit logs for sensitive access, tamper-evident, with retention. Never log secrets, tokens or full card numbers.
- Data retention and deletion, consent, right to erasure. In India, the Digital Personal Data Protection Act (2023) applies, and RBI rules mandate local storage of payment data. Mention data residency when relevant.

## 8. Common attacks and defences (overview)

| Threat | Defence |
|--------|---------|
| SQL injection | Parameterised queries, ORM binding, least-privilege DB user |
| XSS | Output encoding, CSP, HttpOnly cookies |
| CSRF | SameSite cookies, CSRF tokens for cookie-based sessions |
| IDOR / BOLA | Check ownership on every object access |
| Mass assignment | DTOs with explicit fields, not entity binding |
| SSRF | Allow-list outbound hosts, block metadata IPs |
| Brute force and credential stuffing | Rate limiting, lockout, MFA, breached-password checks |
| Insecure deserialisation | Avoid native Java serialisation of untrusted data |
| Vulnerable dependencies | SCA scanning (Dependabot, OWASP Dependency-Check), pin and patch |
| DDoS | Next section |

## 9. DDoS basics

- **Volumetric (L3/L4):** floods the pipe (UDP floods, SYN floods). Defend with a CDN or scrubbing provider, anycast to spread load, SYN cookies, upstream filtering. You cannot absorb it in your own data centre.
- **Application layer (L7):** many valid-looking HTTP requests (expensive search, login). Use a WAF, rate limits per IP and per token, bot detection and challenges (CAPTCHA), caching of expensive endpoints, and autoscaling with a cost cap.
- Make expensive endpoints cheap or authenticated. Use timeouts and connection limits to defend against slow attacks (Slowloris).

## 10. Operations: incidents and postmortems

Alert on user-facing symptoms, have an on-call rotation and runbooks. During an incident: mitigate first (rollback, feature flag off, scale up, fail over), then find the root cause. Write blameless postmortems with timeline, impact, root cause, contributing factors, and action items with owners. Track MTTR (time to recover) as well as MTBF.

---

## Interview Q&A

**Q1. Compare token bucket and leaky bucket.**  
Token bucket lets a client burst up to the bucket capacity and then limits to the refill rate, so it is friendly to bursty clients. Leaky bucket outputs at a fixed rate and queues or drops the rest, giving smooth traffic to a downstream that cannot take bursts.

**Q2. What is the problem with a fixed window counter?**  
A client can send the full limit at the end of one window and the full limit at the start of the next, producing twice the limit in a short span. Sliding window counter or token bucket avoids it.

**Q3. How do you implement a distributed rate limiter?**  
Counters or buckets in Redis keyed by user or API key, updated atomically with a Lua script or `INCR` plus `EXPIRE`. Local pre-checks reduce Redis load, and you decide fail-open or fail-closed on Redis errors. Details in the [rate limiter case](08-system-design/case-rate-limiter.md).

**Q4. What is graceful degradation? Give an example.**  
Dropping non-essential features to keep the core path working. For example, if the recommendation service times out, the product page shows popular items from a cache instead of failing the page.

**Q5. Explain RPO and RTO and how they drive design.**  
RPO is acceptable data loss, RTO is acceptable downtime. An RPO of seconds needs continuous replication, and an RTO of minutes needs a warm standby with automated failover. Stricter targets cost more, so confirm with the business.

**Q6. Active-active multi-region: what makes it hard?**  
Data. Concurrent writes in two regions need conflict resolution or a globally consistent store with higher write latency. Also cross-region latency, split brain handling, and deployment safety. Many systems pick active-passive or a home-region-per-user model.

**Q7. JWT vs server sessions?**  
JWT is stateless to validate, so it scales across services, but revocation before expiry needs a deny list or short lifetimes. Sessions are revocable and small on the wire, but need a shared store. Common: short JWT plus rotating refresh token stored server side.

**Q8. How do you secure service-to-service calls?**  
mTLS for identity and encryption, short-lived credentials or tokens with audience and scope, network policies to limit who can call whom, and authorisation checks inside the service. Do not trust a request just because it comes from the internal network.

**Q9. What is BOLA/IDOR and how do you prevent it?**  
A user accesses another user's object by changing an ID. Prevent it by authorising on the object (compare owner to authenticated user, or filter queries by tenant and user), not only by role, and by using unguessable IDs as defence in depth.

**Q10. How do you protect against DDoS?**  
Use a CDN or DDoS scrubbing service and anycast for volumetric attacks, a WAF and rate limits for application attacks, cache expensive endpoints, require auth, autoscale with a budget limit, and have an incident runbook.

**Q11. Where do you store secrets?**  
In a secret manager (Vault, AWS Secrets Manager, Kubernetes Secrets with encryption), injected at runtime with least privilege, rotated regularly. Never in source control or images, and never in logs.

**Q12. What do you do first when production is on fire?**  
Mitigate: roll back the last deploy, turn off the feature flag, fail over or scale. Communicate status. Gather evidence (dashboards, traces, logs). After service is restored, find the root cause and write a blameless postmortem with action items.

**Q13. Fail-open or fail-closed for a rate limiter when Redis is down?**  
Public read APIs usually fail open so an outage in the limiter does not become a total outage, with a coarse local fallback limit. Login, OTP and payment endpoints should fail closed or use a stricter local limit because abuse there is costly.

**Q14. How do you do safe database failover?**  
Detect failure with multiple checks, promote the most up-to-date replica, fence the old primary so it cannot accept writes (avoids split brain), repoint clients through a stable endpoint or proxy, and verify replication lag and data loss afterwards.

---

## Say this in 60 seconds

"I remove single points of failure, add timeouts, retries with jitter, circuit breakers and bulkheads, and degrade gracefully by dropping non-critical features. I rate limit with a token bucket in Redis, atomic via Lua, and return 429 with Retry-After. I set RPO and RTO with the business and pick backup, warm standby or active-active to match. For security I use OAuth2 with short JWTs, mTLS between services, object-level authorisation, encryption in transit and at rest, and secrets in a vault. I test failure with game days and write blameless postmortems."

**Next:** [Case: URL shortener](08-system-design/case-url-shortener.md)
