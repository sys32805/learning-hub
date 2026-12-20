# Algorithms — Java interview drills

Each topic page explains **what to practice** and links to real Java files on GitHub.

**All packages:** [src/com/interview](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview)

## Topics

| Topic | Site page | Package on GitHub |
|-------|-----------|-------------------|
| Arrays | [arrays.md](03-dsa-and-interview/algorithms/arrays.md) | [array](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/array) |
| Strings | [strings.md](03-dsa-and-interview/algorithms/strings.md) | [string](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/string) |
| Linked list | [linked-list.md](03-dsa-and-interview/algorithms/linked-list.md) | [linklist](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/linklist) |
| Stack & Queue | [stack-queue.md](03-dsa-and-interview/algorithms/stack-queue.md) | [stackqueue](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/stackqueue) |
| Binary search | [binary-search.md](03-dsa-and-interview/algorithms/binary-search.md) | [binarysearch](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/binarysearch) |
| Trees | [trees.md](03-dsa-and-interview/algorithms/trees.md) | [tree](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/tree) |
| Graphs | [graphs.md](03-dsa-and-interview/algorithms/graphs.md) | [graph](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/graph) |
| Dynamic programming | [dp.md](03-dsa-and-interview/algorithms/dp.md) | [dynamic](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/dynamic) |

Also on GitHub: [bits](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/bits) · [number](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/number) · [multiarray](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/multiarray) · [multithreaded](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/multithreaded) · [sort](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/sort) · [recursion](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/recursion)

## How to drill

1. Read the topic page  
2. Open 1–2 GitHub files → rewrite without looking  
3. Do a related [LeetCode](04-leetcode/README.md) problem  

Back: [Interview roadmap](03-dsa-and-interview/INTERVIEW-PREP.md) · [DSA hub](03-dsa-and-interview/README.md)

## Mixed set: name the pattern first
The hardest interview step is choosing the pattern, so practise it alone. For each problem, decide the pattern, the time complexity and the data structure before you open the answer.

**A.** Find the length of the longest substring that has no repeated character.
<details>
<summary>Show answer</summary>

Sliding window with a map of last-seen index. O(n) time. Full solution: [problem 3](04-leetcode/solutions/03-sliding-window.md?id=_3-longest-substring-without-repeating-characters).
</details>

**B.** Given a sorted array and a target, find two numbers that add up to it using O(1) extra space.
<details>
<summary>Show answer</summary>

Two pointers moving inward. O(n) time. Solution: [problem 167](04-leetcode/solutions/00-my-solutions.md?id=_0167-two-sum-ii-input-array-is-sorted).
</details>

**C.** Count the subarrays whose sum equals `k`, where the array can contain negative numbers.
<details>
<summary>Show answer</summary>

Prefix sums with a hash map of how often each prefix has been seen. A sliding window fails here because negatives break the "grow or shrink" rule. O(n) time and space. Solution: [problem 560](04-leetcode/solutions/01-arrays-hashing.md?id=_560-subarray-sum-equals-k).
</details>

**D.** For each day, find how many days until a warmer temperature.
<details>
<summary>Show answer</summary>

Monotonic stack of indices. O(n) time. Solution: [problem 739](03-dsa-and-interview/algorithms/stack-queue.md?id=_739-daily-temperatures).
</details>

**E.** Find the smallest eating speed that finishes all piles within `h` hours.
<details>
<summary>Show answer</summary>

Binary search on the answer, because a speed that works implies every faster speed works. O(n log max). Solution: [problem 875](03-dsa-and-interview/algorithms/binary-search.md?id=_875-koko-eating-bananas).
</details>

**F.** Count the groups of connected land cells in a grid.
<details>
<summary>Show answer</summary>

Graph traversal (BFS or DFS) with a visited mark, counting each new start. O(rows × cols). Solution: [problem 200](03-dsa-and-interview/algorithms/graphs.md?id=_200-number-of-islands).
</details>

## Advanced patterns
Heap, backtracking, trie, union-find, topological sort, Dijkstra, intervals, greedy, monotonic stack: [advanced-patterns.md](03-dsa-and-interview/algorithms/advanced-patterns.md). Problem list: [LeetCode patterns](04-leetcode/patterns-tracker.md).
