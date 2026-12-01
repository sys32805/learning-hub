# Collections

**Idea:** Choose the right structure — `List`, `Set`, `Map`, `Queue` — and know big-O for add/get/contains.

**Folder on GitHub:** [collection](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/concepts/collection)

## Cheat sheet

| Type | When | Example |
|------|------|---------|
| `ArrayList` | Indexed list, fast get | interview arrays → list |
| `LinkedList` | Frequent insert/delete mid | rare in interviews |
| `HashSet` | Unique, fast contains | remove duplicates |
| `TreeSet` | Sorted unique | ordered keys |
| `HashMap` | key → value | frequency maps |
| `TreeMap` | sorted keys | range queries |

## Frequency map pattern (very common)

```java
Map<Character, Integer> freq = new HashMap<>();
for (char c : s.toCharArray()) {
  freq.put(c, freq.getOrDefault(c, 0) + 1);
}
```

## Your files

Browse everything here: [collection on GitHub](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/concepts/collection)

Also see interview notes under concepts: [interview/](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/concepts/interview)

## Next

- [Java 8 streams](03-dsa-and-interview/concepts/java8.md) (collections + streams together)
- [Concepts home](03-dsa-and-interview/concepts/README.md)

---

## Deep dive: internals and complexity (senior interview)

### Complexity table
| Structure | get / contains | add | remove | Order | Notes |
|-----------|----------------|-----|--------|-------|-------|
| `ArrayList` | O(1) by index, O(n) search | O(1) amortised at end, O(n) middle | O(n) | Insertion | Backed by an array, grows by 1.5x |
| `LinkedList` | O(n) | O(1) at ends, O(n) to find middle | O(1) at ends | Insertion | More memory, poor cache locality |
| `ArrayDeque` | O(1) ends | O(1) | O(1) | Insertion | Best stack and queue. No nulls |
| `HashMap` / `HashSet` | O(1) average | O(1) | O(1) | None | Worst case O(log n) with treeified buckets |
| `LinkedHashMap` | O(1) | O(1) | O(1) | Insertion or access | Access order gives an LRU cache |
| `TreeMap` / `TreeSet` | O(log n) | O(log n) | O(log n) | Sorted | Red-black tree. Has floor, ceiling, subMap |
| `PriorityQueue` | O(1) peek | O(log n) | O(log n) poll, O(n) remove(x) | Heap order | Iteration is not sorted |
| `PriorityQueue` build from collection | O(n) | | | | `heapify` |

### HashMap internals
1. `hash = key.hashCode() ^ (hashCode >>> 16)` spreads high bits into low bits.
2. Bucket index = `hash & (capacity - 1)`. Capacity is always a power of two, so the mask replaces modulo.
3. Insert: empty bucket gets a new node. Otherwise walk the chain, compare with `hash` then `equals`. Same key replaces the value.
4. A bucket with 8 or more nodes becomes a red-black tree (only if the table has 64 or more buckets, otherwise it resizes first). It turns back to a list at 6 or fewer.
5. Resize at `size > capacity * 0.75`. Capacity doubles and entries are split into the old index or old index + old capacity. This is why resizing is O(n) but amortised O(1).
6. Not thread-safe. Concurrent resize can lose data or, in old Java versions, loop forever.
7. Allows one `null` key and null values. `ConcurrentHashMap` allows neither.
8. Presize with `new HashMap<>(expected / 0.75 + 1)` when you know the size. Java 19+ has `HashMap.newHashMap(n)`.

```java
// Key rules: equals and hashCode together, immutable fields
public final class OrderKey {
    private final long customerId;
    private final String sku;
    public OrderKey(long customerId, String sku) { this.customerId = customerId; this.sku = sku; }
    @Override public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof OrderKey k)) return false;
        return customerId == k.customerId && sku.equals(k.sku);
    }
    @Override public int hashCode() { return Objects.hash(customerId, sku); }
}
```

### ArrayList details
- Default capacity 10 (lazily allocated), grows to `old + old >> 1`.
- `remove(int)` vs `remove(Object)`: `list.remove(1)` on `List<Integer>` removes the index, not the value. Use `list.remove(Integer.valueOf(1))`.
- Removing while iterating with a for-each throws `ConcurrentModificationException`. Use `Iterator.remove()` or `list.removeIf(...)`.
- `Arrays.asList(...)` is fixed-size (no add or remove) and writes through to the array. `List.of(...)` is fully immutable and rejects nulls.
- `subList` is a view. Changes to it change the parent.
- `trimToSize()` and `ensureCapacity(n)` reduce reallocation.

### Fail-fast and fail-safe
- Fail-fast (`ArrayList`, `HashMap`): the iterator checks `modCount` and throws `ConcurrentModificationException` on structural change. It is a best-effort check, not a thread-safety guarantee.
- Weakly consistent (`ConcurrentHashMap`, `CopyOnWriteArrayList`): never throw, may or may not show concurrent updates.

### Choosing quickly
| Need | Use |
|------|-----|
| Fast lookup by key | `HashMap` |
| Keep insertion order | `LinkedHashMap` / `LinkedHashSet` |
| Sorted keys, range queries, floor/ceiling | `TreeMap` |
| Stack or queue | `ArrayDeque` (not `Stack`, not `LinkedList`) |
| Top-k, scheduling | `PriorityQueue` |
| Unique values | `HashSet` |
| Thread-safe map | `ConcurrentHashMap` |
| Read-mostly shared list | `CopyOnWriteArrayList` |
| Enum keys | `EnumMap` / `EnumSet` (array backed, very fast) |
| Weak cache keys | `WeakHashMap` |

### Common patterns
```java
// group by
Map<String, List<Employee>> byDept = emps.stream().collect(Collectors.groupingBy(Employee::dept));

// count frequencies
Map<String, Long> counts = words.stream().collect(Collectors.groupingBy(w -> w, Collectors.counting()));

// merge
map.merge(key, 1, Integer::sum);
map.computeIfAbsent(key, k -> new ArrayList<>()).add(value);

// sort map by value descending
map.entrySet().stream()
   .sorted(Map.Entry.<String,Integer>comparingByValue().reversed())
   .limit(5)
   .forEach(System.out::println);

// sort with multiple keys
list.sort(Comparator.comparing(Employee::dept).thenComparing(Employee::salary, Comparator.reverseOrder()));

// deque as stack
Deque<Integer> st = new ArrayDeque<>();  st.push(1);  st.pop();  st.peek();
```

### Interview questions to answer aloud
1. What happens on a `HashMap.put` with a colliding key? (steps above)
2. Why is capacity a power of two?
3. What happens if `equals` is overridden but `hashCode` is not?
4. Why prefer `ArrayDeque` over `Stack`? (`Stack` extends `Vector`, synchronised, legacy)
5. How would you implement an LRU cache with the JDK? ([LRU cache](09-lld/lru-cache.md))
6. `TreeMap` with a comparator inconsistent with `equals`: what happens? (Uses the comparator for identity, so "equal" keys collapse.)
7. How does `ConcurrentHashMap` differ from `Collections.synchronizedMap`? ([Concurrency](03-dsa-and-interview/concepts/concurrency-deep-dive.md))
8. Is `HashSet` backed by something? (A `HashMap` with a dummy value.)
