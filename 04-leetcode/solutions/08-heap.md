# Solutions: heap and priority queue

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Trees](04-leetcode/solutions/07-trees.md) | [Backtracking](04-leetcode/solutions/09-backtracking.md) | [Theory: algorithms](03-dsa-and-interview/algorithms/README.md)

Problem 215 is in [my solutions](04-leetcode/solutions/00-my-solutions.md). This page answers the other five rows. Code is LeetCode style and was compiled and run on JDK 25.

**Pattern cue for the whole section:** "k largest", "k smallest", "k closest", "merge k sorted", "running median". To keep the k largest, use a **min**-heap of size k (the root is the weakest of the kept items and is the one to evict). To keep the k smallest, use a **max**-heap. Java's `PriorityQueue` is a min-heap by default.

### 703. Kth Largest Element in a Stream
**Cue:** "kth largest, with items arriving". A min-heap of size k whose root is the answer.
**Brute force:** sort on every add, O(n log n) each. **Optimal:** O(log k) per add, O(k) space.
```java
class KthLargest {
    private final PriorityQueue<Integer> heap = new PriorityQueue<>();
    private final int k;
    public KthLargest(int k, int[] nums) {
        this.k = k;
        for (int x : nums) add(x);
    }
    public int add(int val) {
        heap.offer(val);
        if (heap.size() > k) heap.poll();     // drop the smallest, keep the k largest
        return heap.peek();
    }
}
```
**Dry run:** `k=3`, `nums=[4,5,8,2]`. After the constructor the heap holds `{4,5,8}`. `add(3)` pushes 3 and drops 3, answer 4. `add(5)` pushes 5 and drops 4, heap `{5,5,8}`, answer 5.
[LeetCode 703](https://leetcode.com/problems/kth-largest-element-in-a-stream/)

### 973. K Closest Points to Origin
**Cue:** "k closest" means keep a max-heap of size k ordered by distance, so the farthest kept point is on top and gets evicted.
**Brute force:** sort all points, O(n log n). **Optimal:** O(n log k) time, O(k) space.
```java
class Solution {
    public int[][] kClosest(int[][] points, int k) {
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Long.compare(dist(b), dist(a)));
        for (int[] p : points) {
            heap.offer(p);
            if (heap.size() > k) heap.poll();            // remove the farthest
        }
        return heap.toArray(new int[0][]);
    }
    private long dist(int[] p) { return (long) p[0] * p[0] + (long) p[1] * p[1]; }   // no sqrt needed to compare
}
```
`long` avoids overflow: with coordinates up to 10^4 the square sum is fine in `int`, but it is a cheap habit that survives larger inputs. Do not take the square root, it only adds rounding error.
**Dry run:** `[[3,3],[5,-1],[-2,4]]`, k=2. Squared distances are 18, 26, 20. After the third point the heap has three items and the farthest (26) is removed. Result `[[3,3],[-2,4]]` in any order.
[LeetCode 973](https://leetcode.com/problems/k-closest-points-to-origin/)

### 621. Task Scheduler
**Cue:** the most frequent task decides the length. Place it every `n + 1` slots and fill the gaps with other tasks. (A max-heap simulation also works, O(T log 26).)
**Brute force:** simulate each time unit with a heap. **Optimal:** a formula, O(T) time, O(1) space.
```java
class Solution {
    public int leastInterval(char[] tasks, int n) {
        int[] cnt = new int[26];
        for (char c : tasks) cnt[c - 'A']++;
        int max = 0, withMax = 0;
        for (int c : cnt) max = Math.max(max, c);
        for (int c : cnt) if (c == max) withMax++;
        // (max - 1) full cycles of length n + 1, then the last row holds every task that has the max count
        return Math.max(tasks.length, (max - 1) * (n + 1) + withMax);
    }
}
```
The `Math.max` with `tasks.length` covers the case where there are enough different tasks that no idle slot is needed.
**Dry run:** `AAABBB`, `n=2`. max=3, withMax=2. `(3-1) * 3 + 2 = 8`: `A B idle A B idle A B`. With `n=0` the formula gives `2 * 1 + 2 = 4`, below 6 tasks, so the answer is 6.
[LeetCode 621](https://leetcode.com/problems/task-scheduler/)

### 355. Design Twitter
**Cue:** a news feed is the 10 newest tweets across the user and the people they follow. That is "merge k sorted lists" by time.
**Brute force:** collect every tweet and sort, O(T log T). **This version:** take at most the last 10 tweets of each followed user into a max-heap by time, then pop 10. O(F * 10 * log) per feed, where F is the number of followed users. (A k-way merge that pulls one tweet at a time from each user's list is the same idea with a smaller heap.)
```java
class Twitter {
    private int clock = 0;
    private final Map<Integer, List<int[]>> tweets = new HashMap<>();   // user -> list of {time, tweetId}
    private final Map<Integer, Set<Integer>> follows = new HashMap<>();

    public void postTweet(int userId, int tweetId) {
        tweets.computeIfAbsent(userId, u -> new ArrayList<>()).add(new int[]{clock++, tweetId});
    }

    public List<Integer> getNewsFeed(int userId) {
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> b[0] - a[0]);   // newest first
        Set<Integer> users = new HashSet<>(follows.getOrDefault(userId, Set.of()));
        users.add(userId);
        for (int u : users) {
            List<int[]> list = tweets.get(u);
            if (list == null) continue;
            for (int i = Math.max(0, list.size() - 10); i < list.size(); i++) heap.offer(list.get(i));
        }
        List<Integer> feed = new ArrayList<>();
        while (!heap.isEmpty() && feed.size() < 10) feed.add(heap.poll()[1]);
        return feed;
    }

    public void follow(int followerId, int followeeId) {
        if (followerId != followeeId) follows.computeIfAbsent(followerId, u -> new HashSet<>()).add(followeeId);
    }

    public void unfollow(int followerId, int followeeId) {
        Set<Integer> s = follows.get(followerId);
        if (s != null) s.remove(followeeId);
    }
}
```
A global counter `clock` orders tweets. System time can repeat in one millisecond.
**Dry run:** `postTweet(1,5)`, `getNewsFeed(1)` returns `[5]`. `follow(1,2)`, `postTweet(2,6)`, `getNewsFeed(1)` returns `[6,5]`. `unfollow(1,2)`, `getNewsFeed(1)` returns `[5]`.
[LeetCode 355](https://leetcode.com/problems/design-twitter/)

### 295. Find Median from Data Stream
**Cue:** "running median" means two heaps: a max-heap for the lower half and a min-heap for the upper half. The median sits at their tops.
**Brute force:** keep a sorted list, O(n) per insert. **Optimal:** O(log n) per add, O(1) per median, O(n) space.
```java
class MedianFinder {
    private final PriorityQueue<Integer> low = new PriorityQueue<>(Collections.reverseOrder());   // lower half
    private final PriorityQueue<Integer> high = new PriorityQueue<>();                             // upper half

    public void addNum(int num) {
        low.offer(num);
        high.offer(low.poll());                    // push through low so every low value <= every high value
        if (high.size() > low.size()) low.offer(high.poll());   // keep low the same size or one bigger
    }

    public double findMedian() {
        return low.size() > high.size() ? low.peek() : (low.peek() + (long) high.peek()) / 2.0;
    }
}
```
`(long)` stops `Integer.MAX_VALUE + Integer.MAX_VALUE` from overflowing.
**Dry run:** `add(1)`: low `{1}`. `add(2)`: 2 goes through low into high, sizes 1 and 1, median `(1+2)/2 = 1.5`. `add(3)`: 3 goes into high, then 2 moves back, low `{1,2}`, high `{3}`, median 2.
[LeetCode 295](https://leetcode.com/problems/find-median-from-data-stream/)
