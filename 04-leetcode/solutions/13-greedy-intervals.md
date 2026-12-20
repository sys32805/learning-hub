# Solutions: greedy and intervals

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Dynamic programming](04-leetcode/solutions/12-dp.md) | [Bit manipulation and math](04-leetcode/solutions/14-bit-math.md) | [Theory: advanced patterns](03-dsa-and-interview/algorithms/advanced-patterns.md)

Problem 56 (Merge Intervals) is answered on the [advanced patterns page](03-dsa-and-interview/algorithms/advanced-patterns.md). This page answers the other rows. Code is LeetCode style and was compiled and run on JDK 25.

**Pattern cue for the whole section:** "a local best choice is safe" (greedy), or "ranges that overlap" (sort by start or end, then one pass). Say why the greedy choice is safe. That is what the interviewer asks next.

### 55. Jump Game
**Cue:** you only need the farthest index you can reach, not the jumps themselves.
**Brute force:** DFS or DP over all jumps, O(n^2). **Optimal:** one pass, O(n) time, O(1) space.
```java
class Solution {
    public boolean canJump(int[] nums) {
        int reach = 0;
        for (int i = 0; i < nums.length; i++) {
            if (i > reach) return false;           // stuck before this index
            reach = Math.max(reach, i + nums[i]);
        }
        return true;
    }
}
```
**Dry run:** `[3,2,1,0,4]`. reach is 3 after index 0 and stays 3. At i=4, `4 > 3`, so false. `[2,3,1,1,4]` reaches 4 and returns true.
[LeetCode 55](https://leetcode.com/problems/jump-game/)

### 45. Jump Game II
**Cue:** fewest jumps, assuming the end is reachable. Treat each jump as a BFS level: everything reachable with `j` jumps is one window.
**Optimal:** O(n) time, O(1) space.
```java
class Solution {
    public int jump(int[] nums) {
        int jumps = 0, end = 0, far = 0;
        for (int i = 0; i < nums.length - 1; i++) {
            far = Math.max(far, i + nums[i]);
            if (i == end) { jumps++; end = far; }   // the current window is finished: take one more jump
        }
        return jumps;
    }
}
```
The loop stops before the last index so a jump is not counted when you are already standing on the end.
**Dry run:** `[2,3,1,1,4]`. At i=0 far=2 and i equals end, so jump 1, end=2. At i=2 far=4 and i equals end, so jump 2, end=4. Answer 2.
[LeetCode 45](https://leetcode.com/problems/jump-game-ii/)

### 134. Gas Station
**Cue:** if the total gas is at least the total cost, a start exists. If the tank drops below zero at index `i`, no start from the stations up to `i` can work, so restart at `i + 1`.
**Brute force:** try every start, O(n^2). **Optimal:** one pass, O(n) time, O(1) space.
```java
class Solution {
    public int canCompleteCircuit(int[] gas, int[] cost) {
        int total = 0, tank = 0, start = 0;
        for (int i = 0; i < gas.length; i++) {
            int d = gas[i] - cost[i];
            total += d; tank += d;
            if (tank < 0) { start = i + 1; tank = 0; }
        }
        return total >= 0 ? start : -1;
    }
}
```
**Dry run:** `gas=[1,2,3,4,5]`, `cost=[3,4,5,1,2]`. The tank is negative at i=0, 1 and 2, so start moves to 3. From 3 the tank stays non-negative to the end, and the total is 3 >= 0, so the answer is 3.
[LeetCode 134](https://leetcode.com/problems/gas-station/)

### 435. Non-overlapping Intervals
**Cue:** remove the fewest intervals so none overlap. Keep as many as possible: sort by **end**, and always keep the interval that ends earliest, since it leaves the most room.
**Optimal:** O(n log n) time, O(1) extra space.
```java
class Solution {
    public int eraseOverlapIntervals(int[][] intervals) {
        Arrays.sort(intervals, (a, b) -> Integer.compare(a[1], b[1]));   // compare, not subtract: no overflow
        int removed = 0, end = Integer.MIN_VALUE;
        for (int[] in : intervals) {
            if (in[0] >= end) end = in[1];          // no overlap: keep it
            else removed++;                         // overlap: drop this one (it ends later)
        }
        return removed;
    }
}
```
Touching intervals such as `[1,2]` and `[2,3]` do not overlap, so the test is `>=`.
**Dry run:** `[[1,2],[2,3],[3,4],[1,3]]` sorted by end is `[1,2],[2,3],[1,3],[3,4]`. `[1,3]` starts before end 3, so it is removed. Answer 1.
[LeetCode 435](https://leetcode.com/problems/non-overlapping-intervals/)

### 57. Insert Interval
**Cue:** the list is sorted and has no overlaps. There are three groups: intervals fully before the new one, intervals that overlap it (merge them), and intervals fully after.
**Optimal:** one pass, O(n) time, O(n) for the output.
```java
class Solution {
    public int[][] insert(int[][] intervals, int[] add) {
        List<int[]> out = new ArrayList<>();
        int i = 0, n = intervals.length;
        while (i < n && intervals[i][1] < add[0]) out.add(intervals[i++]);   // ends before the new one starts
        while (i < n && intervals[i][0] <= add[1]) {                         // overlaps: grow the new interval
            add[0] = Math.min(add[0], intervals[i][0]);
            add[1] = Math.max(add[1], intervals[i][1]);
            i++;
        }
        out.add(add);
        while (i < n) out.add(intervals[i++]);                               // everything after
        return out.toArray(new int[0][]);
    }
}
```
**Dry run:** `[[1,3],[6,9]]` and `[2,5]`. `[1,3]` overlaps, so the new interval becomes `[1,5]`. `[6,9]` is after. Result `[[1,5],[6,9]]`.
[LeetCode 57](https://leetcode.com/problems/insert-interval/)

### 252. Meeting Rooms
**Cue:** can one person attend all meetings, which means no two overlap. Sort by start and compare neighbours. (This problem is on LeetCode Premium.)
**Optimal:** O(n log n) time, O(1) extra space.
```java
class Solution {
    public boolean canAttendMeetings(int[][] intervals) {
        Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
        for (int i = 1; i < intervals.length; i++)
            if (intervals[i][0] < intervals[i - 1][1]) return false;   // next starts before the previous ends
        return true;
    }
}
```
**Dry run:** `[[0,30],[5,10],[15,20]]`: 5 is less than 30, so false. `[[1,2],[2,3]]` touch but do not overlap, so true.
[LeetCode 252](https://leetcode.com/problems/meeting-rooms/)

### 253. Meeting Rooms II
**Cue:** the fewest rooms is the largest number of meetings running at once. Sort by start, and keep a min-heap of end times of the rooms in use. If the earliest end is at or before the new start, reuse that room. (Premium problem.)
**Optimal:** O(n log n) time, O(n) space.
```java
class Solution {
    public int minMeetingRooms(int[][] intervals) {
        Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
        PriorityQueue<Integer> ends = new PriorityQueue<>();
        for (int[] in : intervals) {
            if (!ends.isEmpty() && ends.peek() <= in[0]) ends.poll();   // a room is free: reuse it
            ends.add(in[1]);
        }
        return ends.size();
    }
}
```
**Dry run:** `[[0,30],[5,10],[15,20]]`. Meeting 1 takes a room (end 30). Meeting 2 starts at 5 and the earliest end is 30, so a second room opens. Meeting 3 starts at 15 and the earliest end is 10, so it reuses that room. Heap size 2.
[LeetCode 253](https://leetcode.com/problems/meeting-rooms-ii/)

### 763. Partition Labels
**Cue:** each letter must sit in one part, so a part must reach at least the last occurrence of every letter inside it. Record last positions, then extend the end as you scan.
**Optimal:** O(n) time, O(1) space (26 letters).
```java
class Solution {
    public List<Integer> partitionLabels(String s) {
        int[] last = new int[26];
        for (int i = 0; i < s.length(); i++) last[s.charAt(i) - 'a'] = i;
        List<Integer> out = new ArrayList<>();
        int start = 0, end = 0;
        for (int i = 0; i < s.length(); i++) {
            end = Math.max(end, last[s.charAt(i) - 'a']);
            if (i == end) { out.add(end - start + 1); start = end + 1; }
        }
        return out;
    }
}
```
**Dry run:** `"ababcbacadefegdehijhklij"` gives `[9,7,8]`. The first part ends at index 8 (the last `a`, `b` and `c` are all inside `0..8`).
[LeetCode 763](https://leetcode.com/problems/partition-labels/)
