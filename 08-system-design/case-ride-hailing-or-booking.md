# Case study: ride hailing (Uber / Ola) and seat booking (BookMyShow)

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Uses:** [Databases and scaling](08-system-design/databases-and-scaling.md) · [Caching](08-system-design/caching.md) · [Distributed systems theory](08-system-design/distributed-systems-theory.md)

This page covers two common prompts that share the same pattern: matching a scarce resource under concurrency. Part A is ride hailing (geospatial matching), Part B is ticket booking (inventory contention).

---

# Part A: Ride hailing

## A1. Requirements

**Functional**
- Rider requests a ride from pickup to destination and sees a fare estimate.
- The system matches a nearby available driver. The driver accepts or rejects.
- Live location tracking of the driver for the rider, ETA.
- Trip lifecycle: requested, matched, driver arriving, in progress, completed. Payment and rating.

**Non-functional**
- Match within a few seconds. Low latency for location updates.
- High availability. A driver must not be double-assigned and a rider must not get two drivers.
- Scale: city level hot spots (rush hour, rain), national scale overall.

## A2. Estimation

```text
1 M drivers online, each sends GPS every 4 s → 250,000 location updates/s
Ride requests: 1 M rides/day ≈ 12/s average, 100/s peak. Matching is cheap, location ingestion dominates.
Location record 50 B → 250k * 50 B = 12.5 MB/s ingest. Only the latest location per driver is needed for matching (in memory).
History for analytics: 12.5 MB/s * 86,400 ≈ 1 TB/day → stream to cold storage.
```

## A3. API

```http
POST /rides                { "pickup": {"lat":12.97,"lng":77.59}, "drop": {...}, "vehicleType":"AUTO" }
GET  /rides/{id}                         // status, driver, ETA
POST /drivers/{id}/location              // or over a persistent connection (MQTT/WebSocket)
POST /drivers/{id}/offers/{offerId}/accept
WS   /rides/{id}/track                    // live driver position to the rider
```

Drivers keep a persistent connection (MQTT or WebSocket) to send location and receive offers cheaply ([networking](08-system-design/load-balancing-and-networking.md)).

## A4. Geospatial indexing: finding nearby drivers

A naive "compute distance to all drivers" scan is O(N). Use a spatial index:

- **Geohash:** encode lat/lng to a string where a shared prefix means nearby. Bucket drivers by geohash cell. Query the rider's cell and the 8 neighbours (edge effects). Precision 6 is roughly 1.2 km by 0.6 km.
- **Google S2 / Uber H3:** hierarchical cells (S2 on the sphere, H3 hexagons with uniform neighbour distance). Uber uses H3. Cell ID plus neighbours (`gridDisk`) gives candidates.
- **Quadtree:** adaptive subdivision in dense areas, good for in-memory indexes.
- **Redis GEO:** `GEOADD drivers lng lat id`, `GEOSEARCH drivers FROMLONLAT lng lat BYRADIUS 3 km ASC COUNT 20`. Simple and fast, backed by a sorted set with geohash scores. Shard by city or region.

Design: a **location service** keeps the latest position per driver in memory (Redis GEO per city, sharded by region), with a TTL so stale drivers drop out. Driver status (available, on trip) is part of the record, and only available drivers are returned.

## A5. High-level design

```text
 Driver app ──(MQTT/WS)──> Location gateway ──> Kafka "driver-locations" ──> Location service (Redis GEO per city)
                                                                  └──────────> Cold storage / analytics
 Rider app ──> API gateway ──> Ride service ──> Matching service ──> Location service (nearby drivers)
                                   │                  │
                                   │                  └─> Offer dispatcher ──> push/WS to driver (offer with timeout)
                                   ▼
                              Trip DB (sharded by city/ride id)       Pricing service (surge)   ETA / Maps service
                                   │
                              Payment, Notification via Kafka events
```

## A6. Deep dive: matching and avoiding double assignment

1. Ride service creates the ride in `REQUESTED`.
2. Matching queries the location service for the K nearest available drivers within a radius (for example 3 km), and ranks them by ETA (road distance from a routing service, not straight-line), rating and acceptance rate.
3. The dispatcher **offers the ride to one driver at a time** (or a small batch) with a timeout of about 10 s. Offering to many at once makes more rejections and a worse driver experience.
4. To assign, atomically flip the driver state: `available → reserved` with a compare-and-set (a Redis Lua script or conditional DB update `WHERE status='AVAILABLE'`), and the ride from `REQUESTED → MATCHED`. If the CAS fails, another request got that driver, so move on.
5. On accept: ride `MATCHED → ACCEPTED`. On timeout or reject: release the driver (`reserved → available`) and offer to the next.

```java
// Pseudo: atomically reserve a driver for a ride
boolean reserve(String driverId, String rideId) {
    // Lua: if GET driver:{id}:status == 'AVAILABLE' then SET ... 'RESERVED:'..rideId EX 15 return 1 else return 0
    return redis.execute(reserveScript, List.of("driver:" + driverId + ":status"), rideId) == 1L;
}
```

The reservation key has a TTL (15 s), so a crashed dispatcher never leaves the driver stuck.

**Batch matching:** at high demand, matching one request at a time is locally greedy. Systems collect requests over a short window (2 s) and solve an assignment problem (for example Hungarian algorithm or greedy with heuristics) to minimise total pickup time across riders and drivers.

## A7. Deep dive: live tracking and ETA

- Driver location is also pushed to the rider via a WebSocket (or SSE), through a pub/sub topic per trip. Throttle updates to every 2 to 4 s, and smooth on the client.
- The rider's app reconnect must resume from the latest state, so the trip state is the source of truth in the DB, and the live position is ephemeral.
- ETA: a routing and traffic service (graph of roads with live traffic) gives the estimate. Cache by origin and destination cell pairs. Fallback to straight-line distance times a factor if the service is down.

## A8. Pricing and surge

The pricing service computes demand over supply per geo cell in a sliding window (stream processing with Kafka Streams or Flink), and applies a multiplier. Show the upfront fare and lock it to the ride. Cap multipliers by regulation or policy.

## A9. Data and sharding

Trips are sharded by city (locality fits the domain: queries stay in one city) and sub-sharded by ride ID. Hot cities are split further. Location state is partitioned by geo cell or city. Completed trips go to cold storage and the analytics warehouse.

---

# Part B: Seat booking (BookMyShow)

## B1. Requirements

- Browse movies, theatres, shows. Select seats, pay, receive tickets.
- **No double booking** of a seat. Seats are held for a few minutes during payment.
- Handle huge spikes when popular tickets go on sale.

## B2. Data model

```sql
show(show_id, movie_id, screen_id, start_time)
seat(show_id, seat_no, status ENUM('AVAILABLE','HELD','BOOKED'), held_by, hold_expires_at, version,
     PRIMARY KEY (show_id, seat_no))
booking(booking_id PK, user_id, show_id, seats, amount, status, idempotency_key UNIQUE)
```

## B3. Booking flow and concurrency

1. **Hold:** the user picks seats. Atomically hold them:

```sql
UPDATE seat
   SET status='HELD', held_by=:user, hold_expires_at = now() + interval '8 minutes'
 WHERE show_id=:s AND seat_no IN (:seats) AND
       (status='AVAILABLE' OR (status='HELD' AND hold_expires_at < now()));
-- succeeded only if rows_updated == number of requested seats; otherwise roll back the whole transaction
```

2. **Pay:** payment flow as in the [order and payment case](08-system-design/case-ecommerce-order-payment.md) (idempotent, webhook driven).
3. **Confirm:** on payment success, set seats to `BOOKED` (`WHERE held_by=:user AND status='HELD'`) and create the ticket. If the hold expired and someone else took the seat, refund automatically.
4. **Expiry:** a scheduled job or lazy check on read releases expired holds. Lazy expiry in the update condition (above) means no cleanup job is required for correctness.

Options for contention on popular shows:
- **Row-level atomic updates** as above are correct and enough for most cases.
- **Redis** for seat holds (`SET seat:{show}:{no} user NX EX 480`) in front of the DB, giving fast rejection. The DB stays the source of truth for booked seats.
- **Virtual waiting room** and rate limiting for blockbuster releases ([rate limiter](08-system-design/case-rate-limiter.md)).
- **Shard by show ID.** Different shows never contend, a single hot show is one partition, so protect it with the queue.
- Cache the seat map (availability) with short TTL for display, and re-check on hold. Display can be slightly stale, the hold is exact.

## B4. Trade-offs (both parts)

| Decision | Trade-off |
|----------|-----------|
| Offer to one driver at a time | Fewer wasted offers vs slower match |
| Redis GEO | Simple, fast vs memory-only, so rebuild from driver pings after a crash |
| Hold with expiry | Fairness and UX vs seats temporarily unavailable |
| Pessimistic atomic update | Correctness vs contention on hot rows |
| Eventual consistency for seat map display | Speed vs a user may see a seat taken only at hold time |

## B5. Follow-up questions

- How do you handle a driver's poor connectivity? (Offers have timeouts, state is server-side, reconnect resumes, heartbeat marks the driver unavailable after silence.)
- How would you scale location ingestion for a mega city? (Partition by geo cell on the Kafka topic key, regional Redis shards, downsample updates when the driver is stationary.)
- How do you avoid a malicious user holding all seats? (Max seats per booking, rate limits, hold TTL, require login, bot detection.)
- How do you design cancellation and refund? (Policy-driven state machine, release seats back, idempotent refund.)

---

## Interview Q&A

**Q1. How do you find nearby drivers efficiently?**  
Use a spatial index such as geohash, S2 or H3 cells, or Redis GEO. Query the rider's cell and neighbours, filter by status, and rank by road ETA instead of straight-line distance.

**Q2. Geohash vs quadtree vs H3?**  
Geohash is simple string prefixes, but has edge effects and non-uniform cells near the poles. A quadtree adapts to density, and suits in-memory use. H3 hexagons have uniform neighbour distance, which gives cleaner radius queries. In an interview, pick one and mention neighbour cell handling.

**Q3. How do you prevent assigning one driver to two riders?**  
An atomic compare-and-set on driver status (`AVAILABLE → RESERVED`) with a TTL, using a Lua script or a conditional update. If it fails, try the next candidate.

**Q4. How do you handle 250,000 location updates per second?**  
Persistent lightweight connections, Kafka partitioned by region, the latest position per driver kept in memory (Redis GEO sharded by city), downsampling, and writing history asynchronously to cold storage.

**Q5. What happens if the matching service crashes mid-assignment?**  
Reservations have TTLs, ride state is in the DB, and the dispatch is retried by an idempotent workflow keyed by ride ID, so no driver stays stuck and no ride is lost.

**Q6. How do you prevent double booking of a seat?**  
A conditional atomic update on the seat row that only succeeds when status is available (or an expired hold), inside a transaction covering all selected seats, with a unique booking idempotency key.

**Q7. How do you handle seat holds when payment fails or the user leaves?**  
Holds expire (about 5 to 10 minutes). Expiry is checked in the update condition and cleaned by a job. If a payment arrives after expiry and the seat is gone, refund automatically.

**Q8. How do you cope with a blockbuster on-sale spike?**  
A waiting room that admits users at a controlled rate, rate limits, cached read-only seat maps, a Redis layer for fast hold rejection, and autoscaled stateless services. The DB handles only admitted traffic.

**Q9. Why shard trips by city?**  
Most queries and matching are local to a city, so data locality keeps operations single-shard, and load is distributed across cities. Very large cities are sub-sharded.

**Q10. How would you compute surge pricing?**  
A stream job counts requests and available drivers per geo cell in a sliding window and maps the ratio to a multiplier, which is cached per cell for the pricing service. Smooth it over time to avoid flapping.

---

## Say this in 60 seconds

"Both problems assign a scarce resource under concurrency. For rides, drivers stream locations into a per-city Redis GEO index, matching finds nearby available drivers, ranks by road ETA, offers to one at a time, and assigns with an atomic compare-and-set with TTL. Trip data is sharded by city. For booking, seats are held with a conditional atomic update that expires, payment confirms through idempotent webhooks, expired holds are reclaimed, and a waiting room tames spikes."

**Next:** [System design Q&A bank](08-system-design/interview-qa-bank.md)
