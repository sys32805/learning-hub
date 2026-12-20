# Solutions: binary search

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Stack](04-leetcode/solutions/04-stack.md) | [Linked list](04-leetcode/solutions/06-linked-list.md) | [Theory: binary search](03-dsa-and-interview/algorithms/binary-search.md)

Problems 704, 875 and 153 are answered on the [binary search theory page](03-dsa-and-interview/algorithms/binary-search.md). Problems 33 and 4 are in [my solutions](04-leetcode/solutions/00-my-solutions.md). This page answers the other two rows. Code is LeetCode style and was compiled and run on JDK 25.

**Pattern cue for the whole section:** sorted data, or a yes/no test that flips once ("minimum value that works"). Halve the range each step.

### 74. Search a 2D Matrix
**Cue:** each row is sorted and each row starts above the last value of the row before. Read row by row, the matrix is one sorted array of `rows * cols` items.
**Brute force:** scan everything, O(m n). **Optimal:** binary search on the flattened index, O(log(m n)) time, O(1) space.
```java
class Solution {
    public boolean searchMatrix(int[][] m, int target) {
        int rows = m.length, cols = m[0].length;
        int lo = 0, hi = rows * cols - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            int v = m[mid / cols][mid % cols];
            if (v == target) return true;
            if (v < target) lo = mid + 1; else hi = mid - 1;
        }
        return false;
    }
}
```
**Dry run:** `[[1,3,5,7],[10,11,16,20],[23,30,34,60]]`, target 3. lo=0, hi=11, mid=5 is row 1 col 1 = 11, too big, hi=4. mid=2 is 5, too big, hi=1. mid=0 is 1, too small, lo=1. mid=1 is 3, found. Edge: `[[1]]` with target 2 returns false.
[LeetCode 74](https://leetcode.com/problems/search-a-2d-matrix/)

### 410. Split Array Largest Sum
**Cue:** "minimise the largest piece" is a search on the answer. For a cap `x`, count the pieces a greedy split needs. More cap means fewer pieces, so the test flips once.
**Brute force:** try every split into k parts, exponential. **Optimal:** binary search the cap between `max(nums)` and `sum(nums)`, O(n log(sum)) time, O(1) space.
```java
class Solution {
    public int splitArray(int[] nums, int k) {
        int lo = 0, hi = 0;
        for (int x : nums) { lo = Math.max(lo, x); hi += x; }
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (pieces(nums, mid) <= k) hi = mid; else lo = mid + 1;
        }
        return lo;
    }
    private int pieces(int[] nums, int cap) {
        int count = 1, sum = 0;
        for (int x : nums) {
            if (sum + x > cap) { count++; sum = 0; }   // start a new piece
            sum += x;
        }
        return count;
    }
}
```
The lower bound is `max(nums)` because one element cannot be split. If the greedy needs fewer than k pieces you can still split further without raising the largest sum, so `<= k` is the right test.
**Dry run:** `[7,2,5,10,8]`, k=2. lo=10, hi=32. cap 21 needs 2 pieces, hi=21. cap 15 needs 3, lo=16. cap 18 needs 2 (`7+2+5`, `10+8`), hi=18. cap 17 needs 3, lo=18. Answer 18.
[LeetCode 410](https://leetcode.com/problems/split-array-largest-sum/)
