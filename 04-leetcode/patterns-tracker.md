# LeetCode patterns and tracker

**Home:** [LeetCode](04-leetcode/README.md) | **Theory:** [Algorithms](03-dsa-and-interview/algorithms/README.md) | [Advanced patterns](03-dsa-and-interview/algorithms/advanced-patterns.md)

You have about a dozen problems solved. A 30 LPA loop usually needs **150 to 200** across these patterns, with mediums done in 25 to 30 minutes. Do them pattern by pattern, in order. Mark status in your own copy: `[ ]` todo, `[x]` solved, `[r]` revisit.

**Answers:** every row has a link. `[answer]` opens a written solution (cue, brute force, optimal, Java code, dry run) on one of the solution pages below or on the matching [algorithms](03-dsa-and-interview/algorithms/README.md) page. `[my solution]` opens the code from this repo. When a row names two problems (for example `207 / 210`), there is one link per problem or the first link covers both. Try each problem first, then open the answer. Solution pages: [arrays and hashing](04-leetcode/solutions/01-arrays-hashing.md) | [two pointers](04-leetcode/solutions/02-two-pointers.md) | [sliding window](04-leetcode/solutions/03-sliding-window.md) | [stack](04-leetcode/solutions/04-stack.md) | [binary search](04-leetcode/solutions/05-binary-search.md) | [linked list](04-leetcode/solutions/06-linked-list.md) | [trees](04-leetcode/solutions/07-trees.md) | [heap](04-leetcode/solutions/08-heap.md) | [backtracking](04-leetcode/solutions/09-backtracking.md) | [tries](04-leetcode/solutions/10-tries.md) | [graphs](04-leetcode/solutions/11-graphs.md) | [dynamic programming](04-leetcode/solutions/12-dp.md) | [greedy and intervals](04-leetcode/solutions/13-greedy-intervals.md) | [bit manipulation and math](04-leetcode/solutions/14-bit-math.md) | [my solutions](04-leetcode/solutions/00-my-solutions.md).

**Pattern cues (what to notice in the problem text):**
| Pattern | Cue |
|---|---|
| Arrays and hashing | "seen before", "count", "group by", pair in unsorted array |
| Two pointers | sorted input, pair or triple, compare from both ends, in-place partition |
| Sliding window | longest or shortest contiguous part with a property, every window of size k |
| Stack | matching brackets, "next greater", undo order |
| Binary search | sorted or monotonic, "minimum value that works" |
| Linked list | pointers rewiring, cycle, middle (fast and slow) |
| Trees | recursion on left and right, level by level (BFS) |
| Heap | "k largest", "k closest", merge k sorted, running median |
| Backtracking | "all combinations, permutations, subsets", build and undo |
| Graphs | grid regions, shortest path, dependencies (topological sort), connected groups |
| DP | count, min, max, "is it possible" with overlapping choices |
| Greedy and intervals | local best choice is safe, overlapping ranges |

**Method for each problem:** 1) Restate and give examples. 2) Brute force and its complexity. 3) Improve using the pattern. 4) Code. 5) Dry run on an edge case. 6) State time and space. If stuck for 20 minutes, read the hint, then re-solve from scratch next day.

## 1. Arrays and hashing
- [ ] 1 Two Sum · [problem](https://leetcode.com/problems/two-sum/) · [answer](04-leetcode/solutions/01-arrays-hashing.md?id=_1-two-sum)
- [ ] 217 Contains Duplicate (done) · [problem](https://leetcode.com/problems/contains-duplicate/) · [my solution](04-leetcode/solutions/00-my-solutions.md?id=_0217-contains-duplicate)
- [ ] 242 Valid Anagram · [problem](https://leetcode.com/problems/valid-anagram/) · [answer](04-leetcode/solutions/01-arrays-hashing.md?id=_242-valid-anagram)
- [ ] 49 Group Anagrams · [problem](https://leetcode.com/problems/group-anagrams/) · [answer](04-leetcode/solutions/01-arrays-hashing.md?id=_49-group-anagrams)
- [ ] 347 Top K Frequent Elements · [problem](https://leetcode.com/problems/top-k-frequent-elements/) · [answer](04-leetcode/solutions/01-arrays-hashing.md?id=_347-top-k-frequent-elements)
- [ ] 238 Product of Array Except Self · [problem](https://leetcode.com/problems/product-of-array-except-self/) · [answer](04-leetcode/solutions/01-arrays-hashing.md?id=_238-product-of-array-except-self)
- [ ] 128 Longest Consecutive Sequence · [problem](https://leetcode.com/problems/longest-consecutive-sequence/) · [answer](04-leetcode/solutions/01-arrays-hashing.md?id=_128-longest-consecutive-sequence)
- [ ] 560 Subarray Sum Equals K (prefix sum + map) · [problem](https://leetcode.com/problems/subarray-sum-equals-k/) · [answer](04-leetcode/solutions/01-arrays-hashing.md?id=_560-subarray-sum-equals-k)
- [ ] 36 Valid Sudoku · [problem](https://leetcode.com/problems/valid-sudoku/) · [answer](04-leetcode/solutions/01-arrays-hashing.md?id=_36-valid-sudoku)
- [ ] 41 First Missing Positive (hard) · [problem](https://leetcode.com/problems/first-missing-positive/) · [answer](04-leetcode/solutions/01-arrays-hashing.md?id=_41-first-missing-positive)

## 2. Two pointers
- [ ] 125 Valid Palindrome · [problem](https://leetcode.com/problems/valid-palindrome/) · [answer](04-leetcode/solutions/02-two-pointers.md?id=_125-valid-palindrome)
- [ ] 167 Two Sum II (done) · [problem](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) · [my solution](04-leetcode/solutions/00-my-solutions.md?id=_0167-two-sum-ii-input-array-is-sorted)
- [ ] 15 3Sum · [problem](https://leetcode.com/problems/3sum/) · [answer](04-leetcode/solutions/02-two-pointers.md?id=_15-3sum)
- [ ] 11 Container With Most Water · [problem](https://leetcode.com/problems/container-with-most-water/) · [answer](04-leetcode/solutions/02-two-pointers.md?id=_11-container-with-most-water)
- [ ] 42 Trapping Rain Water (hard) · [problem](https://leetcode.com/problems/trapping-rain-water/) · [answer](04-leetcode/solutions/02-two-pointers.md?id=_42-trapping-rain-water-hard)
- [ ] 75 Sort Colors · [problem](https://leetcode.com/problems/sort-colors/) · [answer](04-leetcode/solutions/02-two-pointers.md?id=_75-sort-colors)

## 3. Sliding window
- [ ] 121 Best Time to Buy and Sell Stock · [problem](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) · [answer](04-leetcode/solutions/03-sliding-window.md?id=_121-best-time-to-buy-and-sell-stock)
- [ ] 3 Longest Substring Without Repeating Characters · [problem](https://leetcode.com/problems/longest-substring-without-repeating-characters/) · [answer](04-leetcode/solutions/03-sliding-window.md?id=_3-longest-substring-without-repeating-characters)
- [ ] 424 Longest Repeating Character Replacement · [problem](https://leetcode.com/problems/longest-repeating-character-replacement/) · [answer](04-leetcode/solutions/03-sliding-window.md?id=_424-longest-repeating-character-replacement)
- [ ] 567 Permutation in String · [problem](https://leetcode.com/problems/permutation-in-string/) · [answer](04-leetcode/solutions/03-sliding-window.md?id=_567-permutation-in-string)
- [ ] 76 Minimum Window Substring (hard) · [problem](https://leetcode.com/problems/minimum-window-substring/) · [answer](04-leetcode/solutions/03-sliding-window.md?id=_76-minimum-window-substring-hard)
- [ ] 239 Sliding Window Maximum (hard, deque) · [problem](https://leetcode.com/problems/sliding-window-maximum/) · [answer](04-leetcode/solutions/03-sliding-window.md?id=_239-sliding-window-maximum-hard)

## 4. Stack and monotonic stack
- [ ] 20 Valid Parentheses · [problem](https://leetcode.com/problems/valid-parentheses/) · [answer](03-dsa-and-interview/algorithms/stack-queue.md?id=_20-valid-parentheses)
- [ ] 155 Min Stack · [problem](https://leetcode.com/problems/min-stack/) · [answer](03-dsa-and-interview/algorithms/stack-queue.md?id=_155-min-stack)
- [ ] 150 Evaluate Reverse Polish Notation · [problem](https://leetcode.com/problems/evaluate-reverse-polish-notation/) · [answer](04-leetcode/solutions/04-stack.md?id=_150-evaluate-reverse-polish-notation)
- [ ] 739 Daily Temperatures · [problem](https://leetcode.com/problems/daily-temperatures/) · [answer](03-dsa-and-interview/algorithms/stack-queue.md?id=_739-daily-temperatures)
- [ ] 84 Largest Rectangle in Histogram (hard) · [problem](https://leetcode.com/problems/largest-rectangle-in-histogram/) · [answer](04-leetcode/solutions/04-stack.md?id=_84-largest-rectangle-in-histogram)
- [ ] 853 Car Fleet · [problem](https://leetcode.com/problems/car-fleet/) · [answer](04-leetcode/solutions/04-stack.md?id=_853-car-fleet)

## 5. Binary search
- [ ] 704 Binary Search · [problem](https://leetcode.com/problems/binary-search/) · [answer](03-dsa-and-interview/algorithms/binary-search.md?id=_704-binary-search)
- [ ] 74 Search a 2D Matrix · [problem](https://leetcode.com/problems/search-a-2d-matrix/) · [answer](04-leetcode/solutions/05-binary-search.md?id=_74-search-a-2d-matrix)
- [ ] 875 Koko Eating Bananas (search on answer) · [problem](https://leetcode.com/problems/koko-eating-bananas/) · [answer](03-dsa-and-interview/algorithms/binary-search.md?id=_875-koko-eating-bananas)
- [ ] 153 Find Minimum in Rotated Sorted Array · [problem](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/) · [answer](03-dsa-and-interview/algorithms/binary-search.md?id=_153-find-minimum-in-rotated-sorted-array)
- [ ] 33 Search in Rotated Sorted Array (done) · [problem](https://leetcode.com/problems/search-in-rotated-sorted-array/) · [my solution](04-leetcode/solutions/00-my-solutions.md?id=_0033-search-in-rotated-sorted-array)
- [ ] 4 Median of Two Sorted Arrays (done, hard) · [problem](https://leetcode.com/problems/median-of-two-sorted-arrays/) · [my solution](04-leetcode/solutions/00-my-solutions.md?id=_0004-median-of-two-sorted-arrays)
- [ ] 410 Split Array Largest Sum (hard) · [problem](https://leetcode.com/problems/split-array-largest-sum/) · [answer](04-leetcode/solutions/05-binary-search.md?id=_410-split-array-largest-sum)

## 6. Linked list
- [ ] 206 Reverse Linked List · [problem](https://leetcode.com/problems/reverse-linked-list/) · [answer](03-dsa-and-interview/algorithms/linked-list.md?id=_206-reverse-linked-list)
- [ ] 21 Merge Two Sorted Lists · [problem](https://leetcode.com/problems/merge-two-sorted-lists/) · [answer](03-dsa-and-interview/algorithms/linked-list.md?id=_21-merge-two-sorted-lists)
- [ ] 141 Linked List Cycle, 142 Cycle II · [problem](https://leetcode.com/problems/linked-list-cycle/) · [answer](03-dsa-and-interview/algorithms/linked-list.md?id=_141-linked-list-cycle)
- [ ] 143 Reorder List · [problem](https://leetcode.com/problems/reorder-list/) · [answer](04-leetcode/solutions/06-linked-list.md?id=_143-reorder-list)
- [ ] 19 Remove Nth Node From End · [problem](https://leetcode.com/problems/remove-nth-node-from-end-of-list/) · [answer](04-leetcode/solutions/06-linked-list.md?id=_19-remove-nth-node-from-end-of-list)
- [ ] 2 Add Two Numbers · [problem](https://leetcode.com/problems/add-two-numbers/) · [answer](04-leetcode/solutions/06-linked-list.md?id=_2-add-two-numbers)
- [ ] 138 Copy List with Random Pointer · [problem](https://leetcode.com/problems/copy-list-with-random-pointer/) · [answer](04-leetcode/solutions/06-linked-list.md?id=_138-copy-list-with-random-pointer)
- [ ] 146 LRU Cache · [problem](https://leetcode.com/problems/lru-cache/) · [answer](04-leetcode/solutions/06-linked-list.md?id=_146-lru-cache)
- [ ] 23 Merge k Sorted Lists (hard, heap) · [problem](https://leetcode.com/problems/merge-k-sorted-lists/) · [answer](04-leetcode/solutions/06-linked-list.md?id=_23-merge-k-sorted-lists)

## 7. Trees
- [ ] 226 Invert Binary Tree · [problem](https://leetcode.com/problems/invert-binary-tree/) · [answer](03-dsa-and-interview/algorithms/trees.md?id=_226-invert-binary-tree)
- [ ] 104 Maximum Depth · [problem](https://leetcode.com/problems/maximum-depth-of-binary-tree/) · [answer](03-dsa-and-interview/algorithms/trees.md?id=_104-maximum-depth-of-binary-tree)
- [ ] 543 Diameter of Binary Tree · [problem](https://leetcode.com/problems/diameter-of-binary-tree/) · [answer](04-leetcode/solutions/07-trees.md?id=_543-diameter-of-binary-tree)
- [ ] 110 Balanced Binary Tree · [problem](https://leetcode.com/problems/balanced-binary-tree/) · [answer](04-leetcode/solutions/07-trees.md?id=_110-balanced-binary-tree)
- [ ] 100 Same Tree, 572 Subtree of Another Tree · [problem](https://leetcode.com/problems/same-tree/) · [answer](04-leetcode/solutions/07-trees.md?id=_100-same-tree) · [answer 572](04-leetcode/solutions/07-trees.md?id=_572-subtree-of-another-tree)
- [ ] 235 LCA of BST, 236 LCA of Binary Tree · [problem](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/) · [answer](04-leetcode/solutions/07-trees.md?id=_235-lowest-common-ancestor-of-a-binary-search-tree) · [answer 236](04-leetcode/solutions/07-trees.md?id=_236-lowest-common-ancestor-of-a-binary-tree)
- [ ] 102 Level Order Traversal · [problem](https://leetcode.com/problems/binary-tree-level-order-traversal/) · [answer](03-dsa-and-interview/algorithms/trees.md?id=_102-binary-tree-level-order-traversal)
- [ ] 199 Right Side View · [problem](https://leetcode.com/problems/binary-tree-right-side-view/) · [answer](04-leetcode/solutions/07-trees.md?id=_199-binary-tree-right-side-view)
- [ ] 98 Validate BST · [problem](https://leetcode.com/problems/validate-binary-search-tree/) · [answer](04-leetcode/solutions/07-trees.md?id=_98-validate-binary-search-tree)
- [ ] 230 Kth Smallest in BST · [problem](https://leetcode.com/problems/kth-smallest-element-in-a-bst/) · [answer](04-leetcode/solutions/07-trees.md?id=_230-kth-smallest-element-in-a-bst)
- [ ] 105 Construct from Preorder and Inorder · [problem](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/) · [answer](04-leetcode/solutions/07-trees.md?id=_105-construct-binary-tree-from-preorder-and-inorder-traversal)
- [ ] 124 Binary Tree Maximum Path Sum (hard) · [problem](https://leetcode.com/problems/binary-tree-maximum-path-sum/) · [answer](04-leetcode/solutions/07-trees.md?id=_124-binary-tree-maximum-path-sum)
- [ ] 297 Serialize and Deserialize Binary Tree (hard) · [problem](https://leetcode.com/problems/serialize-and-deserialize-binary-tree/) · [answer](04-leetcode/solutions/07-trees.md?id=_297-serialize-and-deserialize-binary-tree)

## 8. Heap / priority queue
- [ ] 703 Kth Largest in a Stream · [problem](https://leetcode.com/problems/kth-largest-element-in-a-stream/) · [answer](04-leetcode/solutions/08-heap.md?id=_703-kth-largest-element-in-a-stream)
- [ ] 215 Kth Largest Element in an Array (done) · [problem](https://leetcode.com/problems/kth-largest-element-in-an-array/) · [my solution](04-leetcode/solutions/00-my-solutions.md?id=_0215-kth-largest-element-in-an-array)
- [ ] 973 K Closest Points to Origin · [problem](https://leetcode.com/problems/k-closest-points-to-origin/) · [answer](04-leetcode/solutions/08-heap.md?id=_973-k-closest-points-to-origin)
- [ ] 621 Task Scheduler · [problem](https://leetcode.com/problems/task-scheduler/) · [answer](04-leetcode/solutions/08-heap.md?id=_621-task-scheduler)
- [ ] 355 Design Twitter · [problem](https://leetcode.com/problems/design-twitter/) · [answer](04-leetcode/solutions/08-heap.md?id=_355-design-twitter)
- [ ] 295 Find Median from Data Stream (hard, two heaps) · [problem](https://leetcode.com/problems/find-median-from-data-stream/) · [answer](04-leetcode/solutions/08-heap.md?id=_295-find-median-from-data-stream)

## 9. Backtracking
- [ ] 78 Subsets, 90 Subsets II · [problem](https://leetcode.com/problems/subsets/) · [answer](03-dsa-and-interview/algorithms/advanced-patterns.md?id=_78-subsets) · [answer 90](04-leetcode/solutions/09-backtracking.md?id=_90-subsets-ii)
- [ ] 46 Permutations, 47 Permutations II · [problem](https://leetcode.com/problems/permutations/) · [answer](04-leetcode/solutions/09-backtracking.md?id=_46-permutations) · [answer 47](04-leetcode/solutions/09-backtracking.md?id=_47-permutations-ii)
- [ ] 39 Combination Sum, 40 Combination Sum II · [problem](https://leetcode.com/problems/combination-sum/) · [answer](04-leetcode/solutions/09-backtracking.md?id=_39-combination-sum) · [answer 40](04-leetcode/solutions/09-backtracking.md?id=_40-combination-sum-ii)
- [ ] 17 Letter Combinations of a Phone Number · [problem](https://leetcode.com/problems/letter-combinations-of-a-phone-number/) · [answer](04-leetcode/solutions/09-backtracking.md?id=_17-letter-combinations-of-a-phone-number)
- [ ] 22 Generate Parentheses · [problem](https://leetcode.com/problems/generate-parentheses/) · [answer](04-leetcode/solutions/09-backtracking.md?id=_22-generate-parentheses)
- [ ] 79 Word Search · [problem](https://leetcode.com/problems/word-search/) · [answer](04-leetcode/solutions/09-backtracking.md?id=_79-word-search)
- [ ] 131 Palindrome Partitioning · [problem](https://leetcode.com/problems/palindrome-partitioning/) · [answer](04-leetcode/solutions/09-backtracking.md?id=_131-palindrome-partitioning)
- [ ] 51 N-Queens (hard) · [problem](https://leetcode.com/problems/n-queens/) · [answer](04-leetcode/solutions/09-backtracking.md?id=_51-n-queens)

## 10. Tries
- [ ] 208 Implement Trie · [problem](https://leetcode.com/problems/implement-trie-prefix-tree/) · [answer](03-dsa-and-interview/algorithms/advanced-patterns.md?id=_208-implement-trie-prefix-tree)
- [ ] 211 Design Add and Search Words · [problem](https://leetcode.com/problems/design-add-and-search-words-data-structure/) · [answer](04-leetcode/solutions/10-tries.md?id=_211-design-add-and-search-words-data-structure)
- [ ] 212 Word Search II (hard) · [problem](https://leetcode.com/problems/word-search-ii/) · [answer](04-leetcode/solutions/10-tries.md?id=_212-word-search-ii)

## 11. Graphs
- [ ] 200 Number of Islands · [problem](https://leetcode.com/problems/number-of-islands/) · [answer](03-dsa-and-interview/algorithms/graphs.md?id=_200-number-of-islands)
- [ ] 695 Max Area of Island · [problem](https://leetcode.com/problems/max-area-of-island/) · [answer](04-leetcode/solutions/11-graphs.md?id=_695-max-area-of-island)
- [ ] 133 Clone Graph · [problem](https://leetcode.com/problems/clone-graph/) · [answer](04-leetcode/solutions/11-graphs.md?id=_133-clone-graph)
- [ ] 994 Rotting Oranges (multi-source BFS) · [problem](https://leetcode.com/problems/rotting-oranges/) · [answer](03-dsa-and-interview/algorithms/graphs.md?id=_994-rotting-oranges)
- [ ] 207 Course Schedule, 210 Course Schedule II (topological sort) · [problem](https://leetcode.com/problems/course-schedule/) · [answer](03-dsa-and-interview/algorithms/graphs.md?id=_207-course-schedule)
- [ ] 417 Pacific Atlantic Water Flow · [problem](https://leetcode.com/problems/pacific-atlantic-water-flow/) · [answer](04-leetcode/solutions/11-graphs.md?id=_417-pacific-atlantic-water-flow)
- [ ] 130 Surrounded Regions · [problem](https://leetcode.com/problems/surrounded-regions/) · [answer](04-leetcode/solutions/11-graphs.md?id=_130-surrounded-regions)
- [ ] 684 Redundant Connection (union-find) · [problem](https://leetcode.com/problems/redundant-connection/) · [answer](04-leetcode/solutions/11-graphs.md?id=_684-redundant-connection)
- [ ] 323 Number of Connected Components · [problem](https://leetcode.com/problems/number-of-connected-components-in-an-undirected-graph/) · [answer](04-leetcode/solutions/11-graphs.md?id=_323-number-of-connected-components-in-an-undirected-graph)
- [ ] 743 Network Delay Time (Dijkstra) · [problem](https://leetcode.com/problems/network-delay-time/) · [answer](04-leetcode/solutions/11-graphs.md?id=_743-network-delay-time)
- [ ] 787 Cheapest Flights Within K Stops · [problem](https://leetcode.com/problems/cheapest-flights-within-k-stops/) · [answer](04-leetcode/solutions/11-graphs.md?id=_787-cheapest-flights-within-k-stops)
- [ ] 127 Word Ladder (hard) · [problem](https://leetcode.com/problems/word-ladder/) · [answer](04-leetcode/solutions/11-graphs.md?id=_127-word-ladder)

## 12. Dynamic programming
- [ ] 70 Climbing Stairs · [problem](https://leetcode.com/problems/climbing-stairs/) · [answer](03-dsa-and-interview/algorithms/dp.md?id=_70-climbing-stairs)
- [ ] 198 House Robber, 213 House Robber II · [problem](https://leetcode.com/problems/house-robber/) · [answer](03-dsa-and-interview/algorithms/dp.md?id=_198-house-robber) · [answer 213](04-leetcode/solutions/12-dp.md?id=_213-house-robber-ii)
- [ ] 322 Coin Change · [problem](https://leetcode.com/problems/coin-change/) · [answer](04-leetcode/solutions/12-dp.md?id=_322-coin-change)
- [ ] 300 Longest Increasing Subsequence · [problem](https://leetcode.com/problems/longest-increasing-subsequence/) · [answer](04-leetcode/solutions/12-dp.md?id=_300-longest-increasing-subsequence)
- [ ] 139 Word Break · [problem](https://leetcode.com/problems/word-break/) · [answer](03-dsa-and-interview/algorithms/dp.md?id=_139-word-break)
- [ ] 152 Maximum Product Subarray · [problem](https://leetcode.com/problems/maximum-product-subarray/) · [answer](04-leetcode/solutions/12-dp.md?id=_152-maximum-product-subarray)
- [ ] 53 Maximum Subarray · [problem](https://leetcode.com/problems/maximum-subarray/) · [answer](03-dsa-and-interview/algorithms/arrays.md?id=_53-maximum-subarray)
- [ ] 416 Partition Equal Subset Sum · [problem](https://leetcode.com/problems/partition-equal-subset-sum/) · [answer](04-leetcode/solutions/12-dp.md?id=_416-partition-equal-subset-sum)
- [ ] 62 Unique Paths, 64 Minimum Path Sum · [problem](https://leetcode.com/problems/unique-paths/) · [answer](04-leetcode/solutions/12-dp.md?id=_62-unique-paths) · [answer 64](04-leetcode/solutions/12-dp.md?id=_64-minimum-path-sum)
- [ ] 1143 Longest Common Subsequence · [problem](https://leetcode.com/problems/longest-common-subsequence/) · [answer](04-leetcode/solutions/12-dp.md?id=_1143-longest-common-subsequence)
- [ ] 72 Edit Distance · [problem](https://leetcode.com/problems/edit-distance/) · [answer](04-leetcode/solutions/12-dp.md?id=_72-edit-distance)
- [ ] 309 Best Time to Buy and Sell Stock with Cooldown · [problem](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/) · [answer](04-leetcode/solutions/12-dp.md?id=_309-best-time-to-buy-and-sell-stock-with-cooldown)
- [ ] 10 Regular Expression Matching (hard) · [problem](https://leetcode.com/problems/regular-expression-matching/) · [answer](04-leetcode/solutions/12-dp.md?id=_10-regular-expression-matching)

## 13. Greedy and intervals
- [ ] 55 Jump Game, 45 Jump Game II · [problem](https://leetcode.com/problems/jump-game/) · [answer](04-leetcode/solutions/13-greedy-intervals.md?id=_55-jump-game) · [answer 45](04-leetcode/solutions/13-greedy-intervals.md?id=_45-jump-game-ii)
- [ ] 134 Gas Station · [problem](https://leetcode.com/problems/gas-station/) · [answer](04-leetcode/solutions/13-greedy-intervals.md?id=_134-gas-station)
- [ ] 435 Non-overlapping Intervals · [problem](https://leetcode.com/problems/non-overlapping-intervals/) · [answer](04-leetcode/solutions/13-greedy-intervals.md?id=_435-non-overlapping-intervals)
- [ ] 56 Merge Intervals · [problem](https://leetcode.com/problems/merge-intervals/) · [answer](03-dsa-and-interview/algorithms/advanced-patterns.md?id=_56-merge-intervals)
- [ ] 57 Insert Interval · [problem](https://leetcode.com/problems/insert-interval/) · [answer](04-leetcode/solutions/13-greedy-intervals.md?id=_57-insert-interval)
- [ ] 252 / 253 Meeting Rooms I / II · [problem](https://leetcode.com/problems/meeting-rooms/) · [answer](04-leetcode/solutions/13-greedy-intervals.md?id=_252-meeting-rooms)
- [ ] 763 Partition Labels · [problem](https://leetcode.com/problems/partition-labels/) · [answer](04-leetcode/solutions/13-greedy-intervals.md?id=_763-partition-labels)

## 14. Bit manipulation and math
- [ ] 136 Single Number · [problem](https://leetcode.com/problems/single-number/) · [answer](04-leetcode/solutions/14-bit-math.md?id=_136-single-number)
- [ ] 191 Number of 1 Bits · [problem](https://leetcode.com/problems/number-of-1-bits/) · [answer](04-leetcode/solutions/14-bit-math.md?id=_191-number-of-1-bits)
- [ ] 338 Counting Bits · [problem](https://leetcode.com/problems/counting-bits/) · [answer](04-leetcode/solutions/14-bit-math.md?id=_338-counting-bits)
- [ ] 268 Missing Number (done) · [problem](https://leetcode.com/problems/missing-number/) · [my solution](04-leetcode/solutions/00-my-solutions.md?id=_0268-missing-number)
- [ ] 50 Pow(x, n) · [problem](https://leetcode.com/problems/powx-n/) · [answer](04-leetcode/solutions/14-bit-math.md?id=_50-powx-n)

## 15. Your existing solved problems (revisit)
Code for all of them is on one page: [my solutions](04-leetcode/solutions/00-my-solutions.md). The list: [0004](04-leetcode/solutions/00-my-solutions.md?id=_0004-median-of-two-sorted-arrays), [0033](04-leetcode/solutions/00-my-solutions.md?id=_0033-search-in-rotated-sorted-array), [0167](04-leetcode/solutions/00-my-solutions.md?id=_0167-two-sum-ii-input-array-is-sorted), [0215](04-leetcode/solutions/00-my-solutions.md?id=_0215-kth-largest-element-in-an-array), [0217](04-leetcode/solutions/00-my-solutions.md?id=_0217-contains-duplicate), [0268](04-leetcode/solutions/00-my-solutions.md?id=_0268-missing-number), [0448](04-leetcode/solutions/00-my-solutions.md?id=_0448-find-all-numbers-disappeared-in-an-array), [0745](04-leetcode/solutions/00-my-solutions.md?id=_0745-find-smallest-letter-greater-than-target), [0898](04-leetcode/solutions/00-my-solutions.md?id=_0898-transpose-matrix), [1542](04-leetcode/solutions/00-my-solutions.md?id=_1542-consecutive-characters), [1580](04-leetcode/solutions/00-my-solutions.md?id=_1580-shuffle-the-array), [1646](04-leetcode/solutions/00-my-solutions.md?id=_1646-kth-missing-positive-number), [2305](04-leetcode/solutions/00-my-solutions.md?id=_2305-append-k-integers-with-minimal-sum). Re-solve three of them without looking each week.

## Pace guide
| Weeks | Target |
|-------|--------|
| 1 to 4 | Sections 1 to 6, about 60 problems |
| 5 to 8 | Sections 7 to 11, about 50 problems |
| 9 to 10 | Sections 12 to 14, about 40 problems |
| 11 to 12 | Revisit list, timed mixed sets, mock interviews |

Add the solution `.java` file and a short `README.md` under `04-leetcode/Leetcode/<number>-<slug>/` for every problem you solve, in the same format as the existing ones. To show it on the site, paste the code into [my solutions](04-leetcode/solutions/00-my-solutions.md) under a heading named after the folder.
