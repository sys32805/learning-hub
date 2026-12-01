# Case study: search autocomplete (typeahead)

**Level:** SDE-2 / SDE-3
**Home:** [System Design](08-system-design/README.md)
**Uses:** [Caching](08-system-design/caching.md) | [Databases and scaling](08-system-design/databases-and-scaling.md) | [Messaging and streaming](08-system-design/messaging-and-streaming.md)

As a user types "jav", the system suggests "java tutorial", "javascript", "java interview questions". The challenge is **very low latency** (under about 100 ms end to end, so the backend aims for 10 to 20 ms) at a very high request rate.

---

## 1. Requirements
**Functional**
- Return the top K (for example 5 to 10) suggestions for a prefix, ranked by popularity (and optionally personalised or trending).
- Update suggestions as search behaviour changes (not necessarily instantly).
- Basic filtering of offensive or banned terms.

**Non-functional**
- p99 latency under 50 ms at the service. Highly available. Eventual consistency of ranking is fine.
- Scale example: 500 million searches a day. A user types about 5 prefixes per search, so 2.5 billion prefix lookups a day, about 30,000 per second on average and 100,000 or more at peak.

## 2. Estimation
```text
Distinct queries kept: 100 million, average 20 bytes -> about 2 GB of raw text
Trie with top-K per node: several times larger, tens of GB -> shard it or keep only popular queries
Reads: ~100k/s at peak, writes (logging searches): ~6k/s average
```
Reads dominate heavily, so precompute answers and cache.

## 3. Data structure: trie with precomputed top K
Each trie node represents a prefix. Store at **every node the top K completions** with scores, so a lookup is O(length of prefix), with no subtree traversal.
```text
root -> j -> a -> v -> a   [top5 for "java": java, javascript, java tutorial, ...]
```
```java
class Node {
    Map<Character, Node> next = new HashMap<>();
    List<Suggestion> top = new ArrayList<>();       // sorted by score, size <= K
}
List<Suggestion> suggest(String prefix) {
    Node n = root;
    for (char c : prefix.toCharArray()) { n = n.next.get(c); if (n == null) return List.of(); }
    return n.top;                                    // precomputed
}
```
Trade-off: more memory (K entries per node) for O(1)-ish reads. Store suggestion **ids** or shared string references, not copies.
Alternatives: a sorted array of queries with binary search for the range of the prefix, then top K by score (slower for hot prefixes). Elasticsearch completion suggester or Redis sorted sets per prefix for smaller systems.

## 4. Architecture
```text
Browser -> CDN/edge cache -> API gateway -> Suggestion service (in-memory trie shards) -> (miss) -> store
                                                    ^
Search events -> Kafka -> Aggregation jobs (counts per query, windowed) -> Trie builder -> publish snapshot
```
**Read path**
1. Client debounces (wait 100 to 150 ms after the last keystroke) and only requests after at least 1 to 2 characters. It cancels stale requests.
2. Browser cache and CDN cache short prefixes (`Cache-Control: max-age=60`). Short prefixes are very hot and have the same answer for everyone.
3. Suggestion service looks up the in-memory trie, then merges with personalisation or trending if used.

**Write / update path (offline)**
1. Search logs go to Kafka.
2. A batch or streaming job (Spark, Flink) aggregates query counts per time window (hourly plus a recent trending boost).
3. A builder creates a **new trie snapshot** with top-K per node and writes it to object storage.
4. Suggestion servers load the new snapshot and swap it in atomically (build new, then switch a reference), so reads never see a half-built trie.
Updating the live trie on every search would need heavy locking and gives little value, because ranking changes slowly.

## 5. Sharding
- Shard by **prefix range** (a-f, g-m, ...) or by hash of the first 2 or 3 characters. Beware **hot shards** (prefix "s" or "th" is far more common than "x"). Split by observed load, not alphabet.
- Replicate each shard for availability and read capacity.
- Route in the gateway using the prefix.

## 6. Ranking and features
- Score = frequency, decayed over time (recent searches count more), plus a trending boost.
- Personalisation: merge a small per-user history list with global results.
- Language, location and typo tolerance (fuzzy matching with edit distance or n-grams, usually via a search engine).
- Filter blocked terms at build time and again at serving time.
- Don't suggest sensitive private queries: require a minimum number of distinct users per query.

## 7. Failure and degradation
- If the suggestion service is slow or down, return nothing quickly. Autocomplete must never block the search box. Set tight timeouts (about 50 ms).
- Keep the last good snapshot if a new build fails.
- Canary new snapshots and compare click-through before full rollout.

## 8. Metrics
Latency percentiles, cache hit ratio, suggestion click-through rate, zero-result rate, snapshot age, memory per shard.

## 9. Interview answers
**Q: Why a trie and not a SQL `LIKE 'jav%'` query?**
`LIKE` with an index can find the range but then needs a sort by popularity over a possibly huge set for every keystroke. A trie with precomputed top-K answers in microseconds.

**Q: How fresh must suggestions be?**
Minutes to hours is usually fine. Rebuild periodically and add a small real-time trending layer for breaking terms.

**Q: How do you handle 100k requests per second?**
Debounce on the client, cache short prefixes at the edge, serve from memory on replicated shards, and keep lookups O(prefix length).

**Q: How do you update the trie without downtime?**
Build a new immutable snapshot offline and swap the reference atomically.
