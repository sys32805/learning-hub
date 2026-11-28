# Case study: news feed / timeline (Twitter, Instagram style)

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Uses:** [Caching](08-system-design/caching.md) · [Messaging](08-system-design/messaging-and-streaming.md) · [Databases and scaling](08-system-design/databases-and-scaling.md)

---

## 1. Requirements

**Functional**
- Users post short content (text and media).
- Users follow other users.
- Home timeline: a reverse-chronological (or ranked) list of posts from people the user follows.
- Profile timeline: posts by one user.
- Like, reply, repost (counts shown).

**Non-functional**
- Timeline reads must be fast (p99 under 200 ms) and highly available.
- Eventual consistency is fine: a post can appear in followers' feeds within a few seconds.
- Read-heavy (100:1 or more).
- Handle celebrities with tens of millions of followers.

## 2. Estimation

```text
300 M DAU, each opens the feed 10 times/day → 3 B feed reads/day ≈ 35,000 rps avg, ~100,000 peak
Posts: 100 M/day ≈ 1,150 posts/s avg
Average follows: 200 → fan-out writes if pushing: 1,150 * 200 ≈ 230,000 feed inserts/s avg
Post size ~ 300 B text metadata (media in object storage)
Posts storage: 100 M * 300 B = 30 GB/day ≈ 11 TB/year
Feed cache: store 800 post IDs per active user * 8 B = 6.4 KB; 100 M active users ≈ 640 GB in Redis
```

Fan-out writes dominate if we push to every follower, so the celebrity case needs special handling.

## 3. API

```http
POST /api/v1/posts                     { "text": "...", "mediaIds": ["m1"] }
GET  /api/v1/feed?cursor=<id>&limit=20            (home timeline)
GET  /api/v1/users/{id}/posts?cursor=&limit=20     (profile timeline)
POST /api/v1/users/{id}/follow    DELETE /api/v1/users/{id}/follow
POST /api/v1/posts/{id}/like
```

Use **cursor (keyset) pagination** based on post ID or time, not offset, because new posts arrive continuously and offsets cause duplicates and gaps.

## 4. Data model

```text
users(id, name, ...)                       relational
follows(follower_id, followee_id, created_at)   two lookup directions → two tables or two indexes
   followers_by_user(followee_id, follower_id)   // who follows me (for fan-out)
   following_by_user(follower_id, followee_id)   // whom I follow (for pull)
posts(post_id PK [time-ordered Snowflake], author_id, text, media_keys, created_at)
posts_by_author(author_id, post_id DESC)          // profile timeline
feed(user_id, post_id DESC)                        // materialised timeline: Redis list/sorted set
counters(post_id, likes, reposts, replies)         // approximate, in Redis + periodic flush
```

Posts and follows live in a sharded store (Cassandra or sharded MySQL). The materialised feed lives in Redis (sorted set scored by post ID or time, capped at around 800 entries). The graph store can be a dedicated service because "followers of X" lists are huge.

## 5. Two core strategies

### Fan-out on write (push model)
When a user posts, look up followers and insert the post ID into each follower's feed list.
- Read: fast. One lookup of a precomputed list.
- Write: expensive for users with many followers (a 50 M-follower account means 50 M inserts).
- Wastes work on inactive followers.

### Fan-out on read (pull model)
On a feed read, fetch recent posts of everyone the user follows and merge.
- Write: cheap.
- Read: expensive (200 lookups merged), high latency.

### Hybrid (what real systems do)
- Push for normal users (follower count below a threshold such as 10,000 to 100,000).
- **Pull for celebrities:** do not fan out their posts. At read time, merge the precomputed feed with the recent posts of the few celebrities this user follows.
- Push only to **active** followers (logged in within N days). Inactive users get a feed built lazily on next login.

```text
read(user):
   ids = redis.zrevrange(feed:user, 0, 100)                // pushed posts
   for c in user.followedCelebrities: ids += recent(c)     // pulled at read time (cached per celebrity)
   merge by time/rank, take top 20, hydrate posts
```

## 6. High-level design

```text
 Post write path                                  Feed read path
 ---------------                                  --------------
 Client → API → Post service → Posts DB           Client → API → Feed service
              │ publish PostCreated (Kafka)                  │ 1. get post IDs from Redis feed
              ▼                                              │ 2. merge celebrity posts
        Fan-out workers                                      │ 3. hydrate: posts, authors, counters (batch gets, cache)
        │ read followers (graph service)                     │ 4. rank/filter (optional)
        │ for each follower (batched):                       ▼
        │   ZADD feed:{follower} postId                  Response (20 items + next cursor)
        ▼
   Redis feed cache (sharded by user_id)

 Media: client → pre-signed URL → object storage → CDN
```

## 7. Deep dive: fan-out service

- Triggered asynchronously from Kafka (`PostCreated`, key = authorId). Workers fetch follower IDs in pages (the follower list is large, so stream it) and issue Redis pipelined `ZADD` per feed, then `ZREMRANGEBYRANK` to trim to the cap.
- Partition the fan-out across workers: split the follower list into chunks, each a job message, so a 1 M follower fan-out completes in parallel in seconds.
- Fan-out is idempotent (`ZADD` of the same post ID is a no-op), so retries are safe.
- Deleting a post: mark it deleted. The hydrate step filters deleted and blocked posts, avoiding the need to remove it from millions of feeds immediately.
- Unfollow: filter at read time by checking the follow relation for the author, and lazily clean feed entries.
- New follow: backfill the last few posts of the followed user into the follower's feed.

## 8. Deep dive: hydration and caching

The feed stores only post IDs (small). The read path performs a **multi-get** to fetch post bodies from a post cache (Redis or Memcached, with the DB as fallback), authors from a user cache, and counters. Batching keeps it to a few network round trips. Cache hot posts. Counts (likes) are read from counters that are approximate: increments go to Redis and flush to the DB asynchronously, accepting slight inaccuracy.

Hot post (a viral tweet): local in-process cache with a short TTL, and request coalescing to avoid stampedes ([caching](08-system-design/caching.md)).

## 9. Ranking (brief)

Chronological is simplest. For ranked feeds: candidate generation (feed IDs plus recommended), features (author affinity, recency, engagement), a scoring model, and a re-ranker for diversity. Keep ranking in a separate service with a strict latency budget (for example 50 ms) and a fallback to chronological if it times out.

## 10. Media

Images and video go to object storage via pre-signed URLs, are processed asynchronously (resize, transcode into multiple bitrates, HLS), and are served by a CDN. The post stores media keys, not bytes.

## 11. Trade-offs

| Decision | Trade-off |
|----------|-----------|
| Hybrid fan-out | Complexity vs bounded write cost and fast reads |
| Store IDs in feed, hydrate on read | Small memory vs extra lookups |
| Feed cap (800) | Memory vs deep scroll beyond cap falls back to a DB query |
| Approximate counters | Throughput vs exact numbers |
| Eventual consistency | Scale vs a user may not see their own post instantly. Fix by inserting the author's own post into their feed synchronously (read-your-writes) |
| Celebrity threshold | Tune with data: read latency vs fan-out cost |

Failure handling: if Redis feed is lost for a user, rebuild it from the posts of followees (pull) on demand. If fan-out lags, posts appear late but feeds keep working.

## 12. Follow-up questions

- How do you handle a celebrity who has 100 million followers posting? (No push. Followers pull at read time with a per-celebrity cache of recent posts, which is shared by all readers and so hits a cache almost always.)
- How do you design "who to follow" or trending topics? (Offline graph jobs, stream processing with Kafka Streams or Flink for trending with sliding windows and count-min sketch.)
- How do you page a feed that changes? (Cursor on post ID, stable ordering.)
- How would you support deleting or editing a post? (Tombstone plus read-time filtering, edits update the post store and invalidate cache.)

---

## Interview Q&A

**Q1. Fan-out on write or on read?**  
On write gives fast reads at the price of write amplification, on read gives cheap writes with slow reads. Because reads dominate, push for most users, and pull for celebrities (hybrid).

**Q2. What is the celebrity problem and your fix?**  
Pushing one post to tens of millions of feeds is too slow and costly. Skip fan-out for accounts above a follower threshold and merge their recent posts into the feed at read time from a shared cache.

**Q3. Why store only post IDs in the feed cache?**  
IDs are small, so far more users' feeds fit in memory, and post content updates (edits, counts, deletions) apply in one place. The cost is a hydration step with batched cache reads.

**Q4. How do you paginate the feed?**  
Cursor-based on the last seen post ID (time-ordered Snowflake IDs). Offset pagination breaks as new items arrive, and gets slower with depth.

**Q5. How do you scale the fan-out?**  
Kafka-triggered workers split the follower list into chunks processed in parallel, with pipelined Redis writes. Operations are idempotent for safe retries. Only active followers are pushed to.

**Q6. How do you handle post deletions?**  
Mark deleted in the post store and filter during hydration. Cleaning every feed would be an enormous write. Lazy cleanup trims entries over time.

**Q7. Where do likes and counts live?**  
Redis counters updated atomically and flushed to the durable store in batches. Per-user "liked" relations are stored in a sharded store. Counts shown can lag slightly.

**Q8. How do you make sure a user sees their own post immediately?**  
Insert it into their own feed synchronously on write (or merge their recent posts at read time), while followers get it asynchronously.

**Q9. How would you shard the follow graph?**  
Store both directions: followers by user (for fan-out) and following by user (for pull), each sharded by the key user ID. Very large follower lists are paged, and kept in wide-column partitions or a graph service.

**Q10. What happens when Redis feed data is lost?**  
Rebuild lazily: on a miss, compute the feed by pulling recent posts from followees and repopulate. Replicas and persistence reduce how often this happens.

---

## Say this in 60 seconds

"Reads dominate, so I precompute feeds. A post goes to Kafka and fan-out workers insert the post ID into followers' Redis feeds, only for active followers. Celebrities are not pushed: their posts are pulled and merged at read time from a shared cache. Feeds hold IDs only, and a batched hydrate step fetches posts, authors and counters from caches. Pagination uses cursors on time-ordered IDs, deletions are filtered at read time, and everything is eventually consistent except the author's own view."

**Next:** [Case: distributed key-value store](08-system-design/case-distributed-cache-or-kv-store.md)
