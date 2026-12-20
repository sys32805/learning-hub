# Solutions: graphs

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Tries](04-leetcode/solutions/10-tries.md) | [Dynamic programming](04-leetcode/solutions/12-dp.md) | [Theory: graphs](03-dsa-and-interview/algorithms/graphs.md)

Problems 200, 994 and 207/210 are answered on the [graphs theory page](03-dsa-and-interview/algorithms/graphs.md). This page answers the other rows. Code is LeetCode style and was compiled and run on JDK 25.

**Pattern cue for the whole section:** "regions on a grid" is DFS or BFS over cells. "Fewest steps" on an unweighted graph is BFS. "Cheapest path with weights" is Dijkstra (no negative edges) or Bellman-Ford (negative edges, or a limit on the number of edges). "Are these connected" with edges arriving is union-find.

### 695. Max Area of Island
**Cue:** like Number of Islands, but return the size of the biggest region.
**Optimal:** DFS that counts cells and sinks each visited cell, O(m n) time, O(m n) recursion in the worst case.
```java
class Solution {
    public int maxAreaOfIsland(int[][] grid) {
        int best = 0;
        for (int r = 0; r < grid.length; r++)
            for (int c = 0; c < grid[0].length; c++)
                best = Math.max(best, area(grid, r, c));
        return best;
    }
    private int area(int[][] g, int r, int c) {
        if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] == 0) return 0;
        g[r][c] = 0;                                      // mark visited by sinking the cell
        return 1 + area(g, r + 1, c) + area(g, r - 1, c) + area(g, r, c + 1) + area(g, r, c - 1);
    }
}
```
**Dry run:** `[[1,1,0],[0,1,0],[0,0,1]]` has one island of 3 cells and one of 1, so the answer is 3. An all-zero grid returns 0.
[LeetCode 695](https://leetcode.com/problems/max-area-of-island/)

### 133. Clone Graph
**Cue:** a deep copy of a graph that can have cycles. A map from each old node to its copy doubles as the visited set.
**Optimal:** BFS, O(V + E) time, O(V) space.
```java
class Solution {
    static class Node { int val; List<Node> neighbors = new ArrayList<>(); Node(int v) { val = v; } }   // LeetCode supplies this

    public Node cloneGraph(Node node) {
        if (node == null) return null;
        Map<Node, Node> copy = new HashMap<>();
        Deque<Node> q = new ArrayDeque<>();
        copy.put(node, new Node(node.val));
        q.add(node);
        while (!q.isEmpty()) {
            Node cur = q.poll();
            for (Node nb : cur.neighbors) {
                if (!copy.containsKey(nb)) { copy.put(nb, new Node(nb.val)); q.add(nb); }
                copy.get(cur).neighbors.add(copy.get(nb));
            }
        }
        return copy.get(node);
    }
}
```
**Dry run, a cycle:** nodes 1 and 2 pointing at each other. Copy 1, queue 1. Visit 1: neighbour 2 is new, copy it and queue it, link copy1 to copy2. Visit 2: neighbour 1 is already in the map, so only link copy2 to copy1. No infinite loop.
[LeetCode 133](https://leetcode.com/problems/clone-graph/)

### 417. Pacific Atlantic Water Flow
**Cue:** "which cells reach both oceans". Reverse the question: start from each ocean's border and climb to cells of equal or greater height. Cells reached from both are the answer.
**Brute force:** a search from every cell, O((m n)^2). **Optimal:** two border searches, O(m n) time and space.
```java
class Solution {
    public List<List<Integer>> pacificAtlantic(int[][] h) {
        int m = h.length, n = h[0].length;
        boolean[][] pac = new boolean[m][n], atl = new boolean[m][n];
        for (int r = 0; r < m; r++) { dfs(h, pac, r, 0); dfs(h, atl, r, n - 1); }
        for (int c = 0; c < n; c++) { dfs(h, pac, 0, c); dfs(h, atl, m - 1, c); }
        List<List<Integer>> out = new ArrayList<>();
        for (int r = 0; r < m; r++)
            for (int c = 0; c < n; c++)
                if (pac[r][c] && atl[r][c]) out.add(List.of(r, c));
        return out;
    }
    private void dfs(int[][] h, boolean[][] seen, int r, int c) {
        seen[r][c] = true;
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        for (int[] d : dirs) {
            int nr = r + d[0], nc = c + d[1];
            if (nr < 0 || nc < 0 || nr >= h.length || nc >= h[0].length || seen[nr][nc] || h[nr][nc] < h[r][c]) continue;
            dfs(h, seen, nr, nc);                         // moving uphill from the ocean = water flowing downhill to it
        }
    }
}
```
**Dry run:** the 5x5 example `[[1,2,2,3,5],[3,2,3,4,4],[2,4,5,3,1],[6,7,1,4,5],[5,1,1,2,4]]` returns 7 cells, including `[0,4]`, `[2,2]` and `[3,0]`.
[LeetCode 417](https://leetcode.com/problems/pacific-atlantic-water-flow/)

### 130. Surrounded Regions
**Cue:** an `O` region is captured only if it does not touch the border. So find the safe ones from the border instead of testing each region.
**Optimal:** mark border-connected `O` cells as safe, then flip the rest. O(m n) time and space.
```java
class Solution {
    public void solve(char[][] b) {
        int m = b.length, n = b[0].length;
        for (int r = 0; r < m; r++) { mark(b, r, 0); mark(b, r, n - 1); }
        for (int c = 0; c < n; c++) { mark(b, 0, c); mark(b, m - 1, c); }
        for (int r = 0; r < m; r++)
            for (int c = 0; c < n; c++)
                b[r][c] = b[r][c] == 'S' ? 'O' : (b[r][c] == 'O' ? 'X' : b[r][c]);   // safe stays O, the rest is captured
    }
    private void mark(char[][] b, int r, int c) {
        if (r < 0 || c < 0 || r >= b.length || c >= b[0].length || b[r][c] != 'O') return;
        b[r][c] = 'S';
        mark(b, r + 1, c); mark(b, r - 1, c); mark(b, r, c + 1); mark(b, r, c - 1);
    }
}
```
**Dry run:** `XXXX / XOOX / XXOX / XOXX`. The `O` at the bottom (row 3, col 1) is on the border, so it stays. The three inner `O` cells are not connected to the border and become `X`.
[LeetCode 130](https://leetcode.com/problems/surrounded-regions/)

### 684. Redundant Connection
**Cue:** a tree with one extra edge. The edge that joins two nodes that are already connected is the extra one. Union-find answers "already connected" fast.
**Brute force:** after each edge, run a DFS to look for a cycle, O(n^2). **Optimal:** union-find with path compression, almost O(n) time, O(n) space.
```java
class Solution {
    public int[] findRedundantConnection(int[][] edges) {
        int[] parent = new int[edges.length + 1];
        for (int i = 0; i < parent.length; i++) parent[i] = i;
        for (int[] e : edges) {
            int a = find(parent, e[0]), b = find(parent, e[1]);
            if (a == b) return e;                          // already connected: this edge closes a cycle
            parent[a] = b;
        }
        return new int[0];
    }
    private int find(int[] p, int x) {
        while (p[x] != x) { p[x] = p[p[x]]; x = p[x]; }    // path halving
        return x;
    }
}
```
Returning the first closing edge in input order is the right answer, because the problem asks for the last such edge in the input and a tree plus one edge has exactly one cycle.
**Dry run:** `[[1,2],[1,3],[2,3]]`. Union 1-2, union 1-3. Edge 2-3: both have the same root, so return `[2,3]`.
[LeetCode 684](https://leetcode.com/problems/redundant-connection/)

### 323. Number of Connected Components in an Undirected Graph
**Cue:** count groups. Start with n components and subtract one for each edge that joins two different groups.
**Optimal:** union-find, almost O(n + E) time, O(n) space. (DFS over an adjacency list is the same cost.)
```java
class Solution {
    public int countComponents(int n, int[][] edges) {
        int[] parent = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;
        int comps = n;
        for (int[] e : edges) {
            int a = find(parent, e[0]), b = find(parent, e[1]);
            if (a != b) { parent[a] = b; comps--; }
        }
        return comps;
    }
    private int find(int[] p, int x) {
        while (p[x] != x) { p[x] = p[p[x]]; x = p[x]; }
        return x;
    }
}
```
**Dry run:** `n=5`, edges `[[0,1],[1,2],[3,4]]`. Start with 5. Each of the three edges joins two groups, so 5 - 3 = 2.
[LeetCode 323](https://leetcode.com/problems/number-of-connected-components-in-an-undirected-graph/)

### 743. Network Delay Time
**Cue:** time for a signal to reach every node from a start node, with weighted edges. That is the largest shortest-path distance, so Dijkstra.
**Brute force:** Bellman-Ford, O(V E). **Optimal:** Dijkstra with a min-heap, O(E log V) time, O(V + E) space.
```java
class Solution {
    public int networkDelayTime(int[][] times, int n, int k) {
        List<List<int[]>> g = new ArrayList<>();
        for (int i = 0; i <= n; i++) g.add(new ArrayList<>());
        for (int[] t : times) g.get(t[0]).add(new int[]{t[1], t[2]});
        int[] dist = new int[n + 1];
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[k] = 0;
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[1] - b[1]);   // {node, distance}
        pq.add(new int[]{k, 0});
        while (!pq.isEmpty()) {
            int[] cur = pq.poll();
            if (cur[1] > dist[cur[0]]) continue;              // stale entry
            for (int[] e : g.get(cur[0])) {
                int nd = cur[1] + e[1];
                if (nd < dist[e[0]]) { dist[e[0]] = nd; pq.add(new int[]{e[0], nd}); }
            }
        }
        int worst = 0;
        for (int i = 1; i <= n; i++) {
            if (dist[i] == Integer.MAX_VALUE) return -1;      // some node never receives the signal
            worst = Math.max(worst, dist[i]);
        }
        return worst;
    }
}
```
Dijkstra needs non-negative weights. Weights here are 0 or more, so it applies.
**Dry run:** `times=[[2,1,1],[2,3,1],[3,4,1]]`, n=4, k=2. Distances: node 1 is 1, node 3 is 1, node 4 is 2. The answer is 2. With `n=2, k=2, times=[[1,2,1]]` node 1 is unreachable, so the answer is -1.
[LeetCode 743](https://leetcode.com/problems/network-delay-time/)

### 787. Cheapest Flights Within K Stops
**Cue:** cheapest path, but with at most `k + 1` edges. Plain Dijkstra ignores the edge limit, so use Bellman-Ford and run exactly `k + 1` rounds.
**Brute force:** DFS over all paths, exponential. **Optimal:** O(k E) time, O(n) space.
```java
class Solution {
    public int findCheapestPrice(int n, int[][] flights, int src, int dst, int k) {
        int INF = Integer.MAX_VALUE / 2;
        int[] dist = new int[n];
        Arrays.fill(dist, INF);
        dist[src] = 0;
        for (int i = 0; i <= k; i++) {
            int[] next = dist.clone();                        // read from dist, write to next: one edge per round
            for (int[] f : flights)
                if (dist[f[0]] + f[2] < next[f[1]]) next[f[1]] = dist[f[0]] + f[2];
            dist = next;
        }
        return dist[dst] >= INF ? -1 : dist[dst];
    }
}
```
Copying the array each round is the key detail. Without it, one round could chain several edges and break the stop limit.
**Dry run:** `n=4`, flights `[[0,1,100],[1,2,100],[2,0,100],[1,3,600],[2,3,200]]`, src 0, dst 3, k 1. After round 1: city 1 costs 100. After round 2: city 2 costs 200 and city 3 costs 700. The answer is 700. The cheaper path `0-1-2-3` (cost 400) needs 3 flights, so it is not allowed.
[LeetCode 787](https://leetcode.com/problems/cheapest-flights-within-k-stops/)

### 127. Word Ladder
**Cue:** "fewest transformations" where each step changes one letter. Words are nodes, one-letter differences are edges, and BFS gives the fewest steps.
**Brute force:** compare every pair of words to build the graph, O(N^2 L). **Optimal:** BFS that tries all 26 letters at each position, O(N * L * 26 * L) time, O(N L) space.
```java
class Solution {
    public int ladderLength(String beginWord, String endWord, List<String> wordList) {
        Set<String> words = new HashSet<>(wordList);
        if (!words.contains(endWord)) return 0;
        Queue<String> q = new ArrayDeque<>();
        q.add(beginWord);
        words.remove(beginWord);
        int steps = 1;
        while (!q.isEmpty()) {
            for (int sz = q.size(); sz > 0; sz--) {
                char[] cur = q.poll().toCharArray();
                for (int i = 0; i < cur.length; i++) {
                    char orig = cur[i];
                    for (char ch = 'a'; ch <= 'z'; ch++) {
                        cur[i] = ch;
                        String next = new String(cur);
                        if (next.equals(endWord)) return steps + 1;
                        if (words.remove(next)) q.add(next);     // remove = mark visited
                    }
                    cur[i] = orig;
                }
            }
            steps++;
        }
        return 0;
    }
}
```
**Dry run:** `hit -> cog` with `[hot,dot,dog,lot,log,cog]`. Path `hit, hot, dot, dog, cog` has 5 words, so the answer is 5. If `cog` is not in the list, the answer is 0.
[LeetCode 127](https://leetcode.com/problems/word-ladder/)
