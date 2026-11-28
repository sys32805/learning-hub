# Load balancing and networking

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Related:** [Fundamentals](08-system-design/fundamentals-and-estimation.md) · [Caching](08-system-design/caching.md) · [REST API basics](07-rest-api/README.md)

---

## 1. Where a request goes

```text
Client → DNS → CDN (static/cacheable) → Load balancer (L4/L7)
       → API gateway → Service instances → Cache / DB / Queue
```

Each layer can fail or add latency. Know what each one is for.

## 2. Load balancer: L4 vs L7

| | L4 (transport) | L7 (application) |
|---|----------------|------------------|
| Sees | IP, port, TCP/UDP | HTTP method, path, headers, cookies |
| Speed | Very fast, little CPU | Slower, parses requests |
| Features | Connection routing | Path routing, TLS termination, auth, rewrites, header-based canary |
| Examples | AWS NLB, HAProxy (TCP mode), LVS | AWS ALB, Nginx, Envoy, HAProxy (HTTP mode) |

Typical setup: an L4 balancer at the edge for raw throughput, L7 behind it for routing. Cloud users mostly use ALB for HTTP services and NLB for TCP, gRPC at very high volume, or fixed IPs.

## 3. Balancing algorithms

- **Round robin:** rotate across servers. Simple, assumes equal requests and equal servers.
- **Weighted round robin:** bigger servers get more traffic.
- **Least connections:** send to the server with fewest open connections. Good when request durations vary.
- **Least response time:** combines latency and connections.
- **IP hash / consistent hashing:** the same key goes to the same server. Needed for local caches and affinity. Consistent hashing limits remapping when servers change.
- **Power of two choices:** pick two random servers, send to the less loaded. Nearly as good as least connections with much less coordination.

### Consistent hashing

Plain `hash(key) % N` remaps almost every key when N changes. Consistent hashing places servers and keys on a ring. A key goes to the next server clockwise. Adding or removing one server moves only about 1/N of the keys. **Virtual nodes** (100 to 200 per server) smooth out uneven distribution and let stronger machines take more tokens.

```java
// Minimal consistent hash ring
class HashRing {
    private final TreeMap<Long, String> ring = new TreeMap<>();
    private final int vnodes = 150;

    void addNode(String node) {
        for (int i = 0; i < vnodes; i++) ring.put(hash(node + "#" + i), node);
    }
    void removeNode(String node) {
        for (int i = 0; i < vnodes; i++) ring.remove(hash(node + "#" + i));
    }
    String route(String key) {
        Map.Entry<Long, String> e = ring.ceilingEntry(hash(key));
        return (e != null ? e : ring.firstEntry()).getValue();
    }
    private long hash(String s) { /* use murmur3 or similar, not String.hashCode */ return 0; }
}
```

## 4. Health checks and failure handling

- **Active checks:** LB calls `/health` periodically. Mark a node unhealthy after N failures.
- **Passive checks:** LB watches real traffic errors and ejects bad nodes (outlier detection in Envoy).
- Use separate **liveness** (restart me) and **readiness** (send me traffic) endpoints. In Spring Boot Actuator these are `/actuator/health/liveness` and `/actuator/health/readiness`.
- **Connection draining:** on deploy, stop sending new requests, let in-flight ones finish (Spring Boot `server.shutdown=graceful`).
- The LB itself must not be a single point of failure: run it as an active-active pair or a managed cloud service, fronted by DNS or anycast.

## 5. Sticky sessions

Sticky (session affinity) routes a user to the same server via a cookie or IP hash. It is a workaround for stateful servers. Problems: uneven load, lost sessions when the node dies, harder autoscaling. Prefer stateless services with sessions in Redis (Spring Session) or JWT. Use affinity only for things like WebSocket connections that really are tied to one node.

## 6. Reverse proxy vs forward proxy

- **Forward proxy:** sits in front of clients (corporate proxy, VPN). Servers see the proxy.
- **Reverse proxy:** sits in front of servers (Nginx, Envoy). Clients see the proxy. It does TLS termination, caching, compression, rate limiting and routing.

## 7. API gateway

A reverse proxy specialised for APIs. Responsibilities: routing, authentication and token validation, rate limiting and quotas, request/response transformation, aggregation, versioning, observability, canary routing. Examples: Spring Cloud Gateway, Kong, AWS API Gateway, Apigee.

Risks: it becomes a bottleneck and a coupling point. Keep business logic out of it. Do not put heavy orchestration in the gateway; use a Backend-for-Frontend (BFF) service for aggregation per client type.

## 8. CDN

A CDN caches content at edge locations near users. It cuts latency (a Mumbai edge instead of a US origin) and origin load.

- **Pull CDN:** edge fetches from origin on first miss, then caches by TTL. Easiest.
- **Push CDN:** you upload content to the CDN. Good for large, rarely changing files.
- Control with `Cache-Control: max-age`, `s-maxage`, `ETag`, `Vary`. Version file names (`app.3f9a1c.js`) so you can cache forever and still deploy instantly.
- Invalidation (purge) is slow and costly at scale, so prefer versioned URLs.
- CDNs also absorb DDoS and terminate TLS close to the user.

## 9. DNS

DNS maps names to IPs. Records: A/AAAA (IP), CNAME (alias), MX, TXT, NS. Resolvers cache by TTL.

- **DNS load balancing:** return several IPs (round robin). Cached by clients, so failover is slow.
- **GeoDNS / latency-based routing:** return the nearest region. Used for multi-region.
- Lower TTL (30 to 60 s) before a planned migration, since TTL controls how long clients keep the old address.
- Not a replacement for a real load balancer because it does not know server health in real time.

## 10. HTTP versions

- **HTTP/1.1:** one request at a time per connection (head-of-line blocking), browsers open about 6 connections per host. Keep-alive reuses connections.
- **HTTP/2:** multiplexing many streams on one TCP connection, header compression (HPACK), server push (rarely used). TCP-level head-of-line blocking remains when a packet is lost.
- **HTTP/3:** runs on QUIC over UDP. Per-stream loss handling, faster connection setup (0-RTT or 1-RTT), better on mobile networks.
- **gRPC:** HTTP/2 with Protobuf. Compact, typed, streaming. Good for internal service-to-service calls; browsers need gRPC-Web.

## 11. Real-time communication

| Technique | Direction | Notes |
|-----------|-----------|-------|
| Short polling | Client pulls on a timer | Wasteful and delayed. Fine for rare updates |
| Long polling | Client pulls, server holds until data | Works everywhere, one request per event, higher overhead |
| Server-Sent Events (SSE) | Server → client | Simple, over HTTP, auto-reconnect, text only. Good for feeds, notifications |
| WebSocket | Both ways | Persistent TCP, low overhead. Chat, games, collaboration. Needs sticky routing or a pub/sub backplane |

WebSocket scaling: connections are long-lived and bound to a server. Keep a map of `userId → server` in Redis, and use pub/sub (Redis, Kafka) so a message reaching any server can be delivered to the server that holds the recipient's socket. See [Chat system](08-system-design/case-chat-system.md).

## 12. Connection management

- **Keep-alive and pooling:** avoid TCP and TLS handshakes per request. Use a pooled HTTP client (Apache HttpClient, Reactor Netty, OkHttp), and set connect and read timeouts.
- **TLS termination:** at the LB or gateway so services speak plain HTTP inside the trusted network, or re-encrypt for mTLS in a zero-trust setup.
- **Timeouts everywhere:** a missing timeout is a thread leak waiting to happen.

---

## Interview Q&A

**Q1. L4 vs L7 load balancer?**  
L4 routes on IP and port without reading the payload, so it is faster and protocol-agnostic. L7 reads HTTP, so it can route by path or header, terminate TLS, and do canary releases, at higher CPU cost. Use L4 for raw TCP or very high throughput and L7 for HTTP routing.

**Q2. Which load balancing algorithm would you pick for requests with very different durations?**  
Least connections (or least response time), because round robin can pile long requests on one node. If sessions or local caches matter, use consistent hashing on the key.

**Q3. Why consistent hashing and not `hash % N`?**  
With modulo, changing N remaps nearly all keys, which empties caches and floods the database. Consistent hashing remaps about 1/N of keys on a node change. Virtual nodes even out the load.

**Q4. How do health checks work and what is the difference between liveness and readiness?**  
The LB probes an endpoint and removes failing nodes. Liveness says the process is alive and should be restarted if not. Readiness says it can accept traffic (dependencies up, warmed). A node can be live but not ready, for example during startup or while the DB is down.

**Q5. Are sticky sessions a good idea?**  
Usually not. They cause uneven load and lose state on node failure. Make services stateless and keep session data in Redis or a token. Keep affinity only where the connection itself is stateful, such as WebSockets.

**Q6. What does an API gateway do and what should it not do?**  
Routing, authentication, rate limiting, TLS, observability and request shaping. It should not host business logic or heavy orchestration, otherwise it becomes a bottleneck owned by no one. Use a BFF for aggregation.

**Q7. How does a CDN help and how do you deal with invalidation?**  
It serves content from edge locations, reducing latency and origin load. Invalidation is slow and expensive, so use content-hashed file names with long TTLs for assets, and short TTLs or `stale-while-revalidate` for HTML and API responses.

**Q8. How would you do a zero-downtime deployment behind a load balancer?**  
Rolling or blue-green deployment: new instances start, pass readiness, receive traffic, old instances drain connections and shut down gracefully. Database changes must be backward compatible (expand, migrate, contract).

**Q9. WebSocket vs SSE vs long polling?**  
SSE for one-way server push over plain HTTP (notifications, live scores). WebSocket for two-way low-latency (chat, collaboration). Long polling as a fallback where neither is allowed. WebSockets need connection routing and a pub/sub backplane to scale across servers.

**Q10. How do you scale a WebSocket service to millions of connections?**  
Many gateway nodes each holding tens of thousands of sockets (limited by file descriptors and memory). A connection registry (user to node) in Redis. A pub/sub channel or Kafka topic to route messages to the right node. Heartbeats to detect dead clients. Backpressure on slow consumers.

**Q11. HTTP/1.1 vs HTTP/2 vs HTTP/3?**  
HTTP/2 multiplexes streams over one TCP connection, removing HTTP-level head-of-line blocking. TCP packet loss still stalls all streams. HTTP/3 uses QUIC over UDP, so loss only affects the stream concerned, and connections set up faster.

**Q12. How does DNS-based failover behave and what are its limits?**  
You return a different IP when a region is unhealthy. Caches (resolvers, browsers, JVM DNS cache with `networkaddress.cache.ttl`) keep the old address until TTL expires, so failover takes tens of seconds to minutes. For fast failover use anycast or a global load balancer.

**Q13. Forward proxy vs reverse proxy?**  
Forward proxy represents clients to servers. Reverse proxy represents servers to clients, providing TLS termination, caching and routing. Nginx and Envoy usually act as reverse proxies.

---

## Say this in 60 seconds

"Traffic goes DNS, CDN, load balancer, gateway, services. I use L7 for HTTP routing and L4 for raw throughput. Least connections for uneven request times, consistent hashing with virtual nodes when I need key affinity. Readiness controls traffic, liveness controls restarts, and I drain connections on deploy. I avoid sticky sessions by keeping services stateless. The CDN serves versioned static assets. For real-time I choose SSE for one-way push and WebSockets for chat, with a connection registry and pub/sub to route across nodes."

**Next:** [Caching](08-system-design/caching.md)
