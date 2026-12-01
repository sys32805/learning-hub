# Graphs (interview)

**Goal:** BFS/DFS, cycle detection, topological sort, shortest path (Dijkstra / Bellman-Ford), bipartite.

**Package:** [com.interview.graph](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/graph)

## Patterns

```java
// BFS adjacency list
Map<Integer, List<Integer>> g = ...;
boolean[] seen = new boolean[n];
Queue<Integer> q = new ArrayDeque<>();
q.add(start); seen[start] = true;
while (!q.isEmpty()) {
  int u = q.poll();
  for (int v : g.getOrDefault(u, Collections.emptyList())) {
    if (!seen[v]) { seen[v] = true; q.add(v); }
  }
}
```

## Start with these files

| File | GitHub |
|------|--------|
| `BellmanFordShortestPath.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/graph/BellmanFordShortestPath.java) |
| `BiparteGraph.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/graph/BiparteGraph.java) |
| `ArticulationPoint.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/graph/ArticulationPoint.java) |
| `AlientDictionary.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/graph/AlientDictionary.java) |
| Cycle / topo | browse [folder](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/graph) |

## Next

[dp.md](03-dsa-and-interview/algorithms/dp.md)

---

## Deep dive: representation, traversal, and when to use what

### Representations
```java
// adjacency list: use this by default. Space O(V + E)
List<List<Integer>> g = new ArrayList<>();
for (int i = 0; i < n; i++) g.add(new ArrayList<>());
g.get(u).add(v);  g.get(v).add(u);                  // undirected: add both ways

// weighted: store int[]{to, weight}
// grid as a graph: neighbours are the 4 (or 8) cells around, no explicit edges
int[][] dirs = {{1,0},{-1,0},{0,1},{0,-1}};
```
Adjacency matrix: O(V^2) space, O(1) edge lookup. Only for dense graphs or small V.

### Which algorithm
| Problem | Use | Time |
|---------|-----|------|
| Visit everything, connected components, flood fill | DFS or BFS | O(V + E) |
| Shortest path in an **unweighted** graph or grid | BFS | O(V + E) |
| Shortest path with **non-negative weights** | Dijkstra (heap) | O((V + E) log V) |
| Shortest path with negative weights, detect negative cycle | Bellman-Ford | O(V * E) |
| All pairs shortest path (small V) | Floyd-Warshall | O(V^3) |
| Order with dependencies, detect cycle in a directed graph | Topological sort (Kahn or DFS) | O(V + E) |
| Connectivity queries, cycle in undirected graph, group merging | Union-find | near O(1) each |
| Minimum spanning tree | Kruskal (union-find) or Prim (heap) | O(E log E) |
| Bipartite check, two-colouring | BFS/DFS with colours | O(V + E) |

Templates for topological sort, Dijkstra and union-find: [Advanced patterns](03-dsa-and-interview/algorithms/advanced-patterns.md).

### DFS on a grid (number of islands)
```java
int numIslands(char[][] grid) {
    int count = 0;
    for (int r = 0; r < grid.length; r++)
        for (int c = 0; c < grid[0].length; c++)
            if (grid[r][c] == '1') { count++; sink(grid, r, c); }
    return count;
}
void sink(char[][] g, int r, int c) {
    if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] != '1') return;
    g[r][c] = '0';                                   // mark visited
    sink(g, r + 1, c); sink(g, r - 1, c); sink(g, r, c + 1); sink(g, r, c - 1);
}
```
Ask whether you may modify the input. If not, use a `boolean[][] visited`. Large grids can overflow the stack, so mention BFS.

### Multi-source BFS (rotting oranges, walls and gates)
Put **all** sources in the queue at distance 0, then run one BFS. The first time a cell is reached is its minimum distance.

### BFS shortest path with parent tracking
```java
int[] dist = new int[n]; Arrays.fill(dist, -1);
Deque<Integer> q = new ArrayDeque<>();
dist[src] = 0; q.add(src);
while (!q.isEmpty()) {
    int u = q.poll();
    for (int v : g.get(u)) if (dist[v] == -1) { dist[v] = dist[u] + 1; q.add(v); }
}
```
Mark visited **when you enqueue**, not when you dequeue, or nodes get queued many times.

### Cycle detection
- Undirected: DFS and fail if you meet a visited node that is not the parent, or use union-find.
- Directed: DFS with three states (unvisited, in current path, done), or Kahn's algorithm (cycle exists if not all nodes are processed).

### Word ladder style problems
Nodes are states (words, board configurations, lock combinations). Edges are one move. BFS gives the minimum number of moves. Bidirectional BFS halves the search depth.

### Pitfalls
- Forgetting a visited set (infinite loop).
- Disconnected graphs: loop over all start nodes.
- Self loops, parallel edges, directed vs undirected input.
- Using DFS for shortest path on unweighted graphs (wrong). Use BFS.
- Using Dijkstra with negative edges (wrong).

**Practice:** [LeetCode patterns, section 11](04-leetcode/patterns-tracker.md).
