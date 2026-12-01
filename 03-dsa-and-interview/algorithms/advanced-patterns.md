# Advanced patterns: heap, backtracking, trie, union-find, topological sort, greedy, intervals

**Home:** [Algorithms](03-dsa-and-interview/algorithms/README.md) | **Practice list:** [LeetCode patterns](04-leetcode/patterns-tracker.md)

For each pattern: when to recognise it, the template in Java, and complexity.

## 1. Heap / priority queue
**Recognise:** "k largest/smallest", "top k frequent", "merge k sorted", "median of a stream", "schedule by priority".
```java
// Top K frequent elements: min-heap of size k, O(n log k)
Map<Integer, Integer> freq = new HashMap<>();
for (int x : nums) freq.merge(x, 1, Integer::sum);
PriorityQueue<Map.Entry<Integer, Integer>> pq = new PriorityQueue<>(Comparator.comparingInt(Map.Entry::getValue));
for (var e : freq.entrySet()) {
    pq.offer(e);
    if (pq.size() > k) pq.poll();             // drop the smallest frequency
}
int[] ans = new int[k];
for (int i = k - 1; i >= 0; i--) ans[i] = pq.poll().getKey();
```
Max-heap: `new PriorityQueue<>(Collections.reverseOrder())`. Use `Integer.compare(a, b)` in comparators, not subtraction (overflow).

**Two heaps (median):** max-heap for the lower half, min-heap for the upper half. Keep sizes equal (or lower has one extra). Median is the top of the lower heap, or the average of both tops.

## 2. Backtracking
**Recognise:** "all subsets / permutations / combinations", "generate all valid ...", constraints like N-Queens.
Template: choose, explore, un-choose.
```java
List<List<Integer>> subsets(int[] nums) {
    List<List<Integer>> res = new ArrayList<>();
    backtrack(nums, 0, new ArrayList<>(), res);
    return res;
}
void backtrack(int[] nums, int start, List<Integer> path, List<List<Integer>> res) {
    res.add(new ArrayList<>(path));            // copy the current path
    for (int i = start; i < nums.length; i++) {
        path.add(nums[i]);                     // choose
        backtrack(nums, i + 1, path, res);     // explore (i + 1: each element once; i: reuse allowed)
        path.remove(path.size() - 1);          // un-choose
    }
}
```
Duplicates in input: sort first, then `if (i > start && nums[i] == nums[i-1]) continue;`.
Prune early (sum exceeds target, invalid placement). Complexity is exponential, for example O(2^n * n) for subsets and O(n! * n) for permutations.

## 3. Trie
**Recognise:** prefix search, autocomplete, word dictionary, word search with many words.
```java
class Trie {
    private static class Node { Node[] next = new Node[26]; boolean end; }
    private final Node root = new Node();

    void insert(String w) {
        Node n = root;
        for (char c : w.toCharArray()) {
            int i = c - 'a';
            if (n.next[i] == null) n.next[i] = new Node();
            n = n.next[i];
        }
        n.end = true;
    }
    boolean search(String w) { Node n = find(w); return n != null && n.end; }
    boolean startsWith(String p) { return find(p) != null; }
    private Node find(String s) {
        Node n = root;
        for (char c : s.toCharArray()) {
            n = n.next[c - 'a'];
            if (n == null) return null;
        }
        return n;
    }
}
```
Insert and lookup are O(length). Use a `HashMap<Character, Node>` for large alphabets.

## 4. Union-Find (disjoint set)
**Recognise:** connected components, "are these connected?", cycle in an undirected graph, grouping (accounts merge), Kruskal MST.
```java
class UnionFind {
    private final int[] parent, size;
    int components;
    UnionFind(int n) {
        parent = new int[n]; size = new int[n]; components = n;
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    }
    int find(int x) {
        while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }   // path compression
        return x;
    }
    boolean union(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;                       // already connected: a cycle edge
        if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra; size[ra] += size[rb]; components--;   // union by size
        return true;
    }
}
```
Near O(1) per operation (inverse Ackermann).

## 5. Topological sort
**Recognise:** dependencies, prerequisites, build order, "can all tasks be finished" (cycle detection in a directed graph).
```java
// Kahn's algorithm (BFS on in-degree)
int[] order = new int[n]; int idx = 0;
int[] indeg = new int[n];
List<List<Integer>> g = new ArrayList<>();
for (int i = 0; i < n; i++) g.add(new ArrayList<>());
for (int[] e : edges) { g.get(e[0]).add(e[1]); indeg[e[1]]++; }

Deque<Integer> q = new ArrayDeque<>();
for (int i = 0; i < n; i++) if (indeg[i] == 0) q.add(i);
while (!q.isEmpty()) {
    int u = q.poll();
    order[idx++] = u;
    for (int v : g.get(u)) if (--indeg[v] == 0) q.add(v);
}
boolean hasCycle = idx != n;                  // if not all nodes processed there is a cycle
```
O(V + E).

## 6. Shortest path (Dijkstra)
**Recognise:** weighted graph, non-negative weights, minimum cost.
```java
int[] dist = new int[n]; Arrays.fill(dist, Integer.MAX_VALUE); dist[src] = 0;
PriorityQueue<int[]> pq = new PriorityQueue<>(Comparator.comparingInt(a -> a[1]));   // {node, distance}
pq.offer(new int[]{src, 0});
while (!pq.isEmpty()) {
    int[] cur = pq.poll();
    int u = cur[0];
    if (cur[1] > dist[u]) continue;                    // stale entry
    for (int[] edge : graph.get(u)) {                  // {to, weight}
        int v = edge[0], nd = dist[u] + edge[1];
        if (nd < dist[v]) { dist[v] = nd; pq.offer(new int[]{v, nd}); }
    }
}
```
O((V + E) log V). Negative edges: Bellman-Ford. Unweighted: plain BFS.

## 7. Intervals
**Recognise:** merge, insert, overlap, meeting rooms. **First step: sort by start.**
```java
// Merge intervals
Arrays.sort(intervals, Comparator.comparingInt(a -> a[0]));
List<int[]> out = new ArrayList<>();
int[] cur = intervals[0];
for (int i = 1; i < intervals.length; i++) {
    if (intervals[i][0] <= cur[1]) cur[1] = Math.max(cur[1], intervals[i][1]);   // overlap: extend
    else { out.add(cur); cur = intervals[i]; }
}
out.add(cur);
```
Meeting rooms II: sort starts and ends separately and sweep, or use a min-heap of end times. O(n log n).

## 8. Greedy
**Recognise:** a local best choice leads to the global best, usually after sorting. Examples: jump game, interval scheduling, gas station, task scheduler.
Proof idea to say aloud: "exchange argument": swapping any optimal solution towards the greedy choice never makes it worse. If you can't argue it, suspect DP.

## 9. Monotonic stack
**Recognise:** next greater/smaller element, histogram, temperatures.
```java
int[] res = new int[n];
Deque<Integer> st = new ArrayDeque<>();                 // indices, temperatures decreasing
for (int i = 0; i < n; i++) {
    while (!st.isEmpty() && t[i] > t[st.peek()]) {
        int j = st.pop();
        res[j] = i - j;
    }
    st.push(i);
}
```
O(n) because each index is pushed and popped once.

## 10. Choosing quickly
| Clue in the question | Try |
|----------------------|-----|
| Sorted array, find pair / target | Two pointers, binary search |
| Contiguous subarray / substring with condition | Sliding window, prefix sums |
| "Top K", "K-th" | Heap, quickselect |
| All combinations / arrangements | Backtracking |
| Optimal with overlapping subproblems | DP |
| Shortest path, unweighted | BFS |
| Shortest path, weighted | Dijkstra |
| Dependencies / ordering | Topological sort |
| Connectivity / merging groups | Union-find |
| Prefix of strings | Trie |
| Next greater / smaller | Monotonic stack |
| Intervals | Sort by start, sweep |
