# LLD: LRU cache

**Home:** [LLD](09-lld/README.md) | **Also:** [LeetCode 146](https://leetcode.com/problems/lru-cache/)

## Requirements
- `get(key)` and `put(key, value)` in O(1).
- Fixed capacity. When full, evict the **least recently used** entry.
- Both `get` and `put` count as a use.
- Thread-safe (follow-up).

## Design
- `HashMap<K, Node>` gives O(1) lookup.
- Doubly linked list keeps order: head side = most recent, tail side = least recent.
- Sentinel head and tail nodes remove null checks.
- Move to front on access, remove from the tail on overflow.

```text
head <-> [most recent] <-> ... <-> [least recent] <-> tail
```

## Code
```java
public class LRUCache<K, V> {

    private static final class Node<K, V> {
        final K key;
        V value;
        Node<K, V> prev, next;
        Node(K key, V value) { this.key = key; this.value = value; }
    }

    private final int capacity;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private final Node<K, V> head = new Node<>(null, null);   // sentinel
    private final Node<K, V> tail = new Node<>(null, null);   // sentinel

    public LRUCache(int capacity) {
        if (capacity <= 0) throw new IllegalArgumentException("capacity must be > 0");
        this.capacity = capacity;
        head.next = tail;
        tail.prev = head;
    }

    public synchronized V get(K key) {
        Node<K, V> n = map.get(key);
        if (n == null) return null;
        moveToFront(n);
        return n.value;
    }

    public synchronized void put(K key, V value) {
        Node<K, V> n = map.get(key);
        if (n != null) {
            n.value = value;
            moveToFront(n);
            return;
        }
        if (map.size() == capacity) {
            Node<K, V> lru = tail.prev;
            unlink(lru);
            map.remove(lru.key);
        }
        Node<K, V> fresh = new Node<>(key, value);
        map.put(key, fresh);
        addAfterHead(fresh);
    }

    private void moveToFront(Node<K, V> n) { unlink(n); addAfterHead(n); }

    private void unlink(Node<K, V> n) {
        n.prev.next = n.next;
        n.next.prev = n.prev;
    }

    private void addAfterHead(Node<K, V> n) {
        n.next = head.next;
        n.prev = head;
        head.next.prev = n;
        head.next = n;
    }
}
```

## Shortcut with the JDK (say it, then show the long version)
```java
class SimpleLru<K, V> extends LinkedHashMap<K, V> {
    private final int cap;
    SimpleLru(int cap) { super(16, 0.75f, true); this.cap = cap; }   // true = access order
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> e) { return size() > cap; }
}
```

## Complexity
Time O(1) for get and put. Space O(capacity).

## Follow-ups
| Question | Answer |
|----------|--------|
| Thread safety? | `synchronized` as above is correct but a bottleneck. Options: a `ReentrantLock`, striping (shard the cache into N segments by key hash, each with its own lock), or Caffeine. |
| Why not `ConcurrentHashMap` alone? | Order updates are separate from map updates, so the pair is not atomic. |
| TTL expiry? | Store an expiry time on the node. Check on `get` (lazy) and run a periodic cleaner. |
| LFU instead? | Map of key to node, plus a map of frequency to a linked list, plus `minFreq`. O(1) too. |
| Pluggable eviction? | `EvictionPolicy` interface (Strategy): `onAccess(key)`, `evict()`. LRU and LFU implement it. |
| Distributed? | Redis with `maxmemory-policy allkeys-lru`. See [Caching](08-system-design/caching.md). |
