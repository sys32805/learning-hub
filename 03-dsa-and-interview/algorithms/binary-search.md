# Binary search (interview)

**Goal:** classic search, first/last occurrence, search in rotated array, answer-on-range (binary search on answer).

**Package:** [com.interview.binarysearch](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/binarysearch)

## Pattern

```java
int lo = 0, hi = n - 1;
while (lo <= hi) {
  int mid = lo + (hi - lo) / 2;
  if (ok(mid)) { /* record + move */ }
  else { /* other side */ }
}
```

## Start with these files

| File | GitHub |
|------|--------|
| `BinarySearch.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/binarysearch/BinarySearch.java) |
| `FirstOccurrenceOfNumberInSortedArray.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/binarysearch/FirstOccurrenceOfNumberInSortedArray.java) |
| `CircularBinarySearch.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/binarysearch/CircularBinarySearch.java) |
| `MedianOfTwoSortedArray.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/binarysearch/MedianOfTwoSortedArray.java) |
| `FloorAndCeilingSortedArray.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/binarysearch/FloorAndCeilingSortedArray.java) |

## Related LeetCode in your repo

- [0033 search in rotated sorted array](https://github.com/sys32805/learning-hub/tree/main/04-leetcode/Leetcode/0033-search-in-rotated-sorted-array)
- [0004 median of two sorted arrays](https://github.com/sys32805/learning-hub/tree/main/04-leetcode/Leetcode/0004-median-of-two-sorted-arrays)

## Next

[trees.md](03-dsa-and-interview/algorithms/trees.md)

---

## Deep dive: binary search beyond "find x"

### The safe template (first index where condition is true)
```java
int lo = 0, hi = n;                      // search space [lo, hi), hi = n means "not found / past the end"
while (lo < hi) {
    int mid = lo + (hi - lo) / 2;        // no overflow
    if (check(mid)) hi = mid;            // mid could be the answer, keep it
    else lo = mid + 1;
}
return lo;                               // first index where check is true (or n)
```
Everything is the same problem: find the **boundary** between false and true in a monotonic predicate. `check` for lower bound is `a[mid] >= target`, for upper bound `a[mid] > target`.

### Search on the answer
The answer is a number in a range and feasibility is monotonic.
```java
// Koko eating bananas: minimum speed k to finish in h hours
int minEatingSpeed(int[] piles, int h) {
    int lo = 1, hi = Arrays.stream(piles).max().getAsInt();
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        long hours = 0;
        for (int p : piles) hours += (p + mid - 1) / mid;        // ceil division
        if (hours <= h) hi = mid; else lo = mid + 1;
    }
    return lo;
}
```
Other problems of this type: ship packages within D days, split array largest sum, minimise the maximum distance, capacity problems, square root.

### Rotated sorted array
At least one half `[lo, mid]` or `[mid, hi]` is sorted. Check if the target lies inside the sorted half, otherwise go to the other half. Duplicates break this and make the worst case O(n).

### Bounds and pitfalls
- `(lo + hi) / 2` can overflow. Use `lo + (hi - lo) / 2`.
- Infinite loop when `lo = mid` with `mid` rounding down. Use the half-open template above.
- Off-by-one: decide up front whether `hi` is inclusive.
- Floating point search: loop a fixed number of iterations (for example 100) instead of comparing equality.
- Java helpers: `Arrays.binarySearch` (returns `-(insertionPoint) - 1` when absent), `Collections.binarySearch`, `TreeMap.floorKey/ceilingKey`.

### Complexity
O(log n) per search. For search on the answer: O(log(range) * cost of check).

## Practice: cover the answer, then check
Try each problem on paper first. Say the loop condition (`<=` or `<`) and what `lo` and `hi` mean before you write code. Then open the answer. Code is LeetCode style and was compiled and run on JDK 25.

#### 704. Binary Search
Find `target` in a sorted array, return its index or -1. ([LeetCode 704](https://leetcode.com/problems/binary-search/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Search the closed range `[lo, hi]`, so the loop runs while `lo <= hi` and both bounds move past `mid`. O(log n) time, O(1) space. Write `mid = lo + (hi - lo) / 2`: `(lo + hi) / 2` overflows `int` for very large arrays. Edge: an empty array gives `hi = -1`, the loop never runs, return -1.

```java
class Solution {
    public int search(int[] nums, int target) {
        int lo = 0, hi = nums.length - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) lo = mid + 1; else hi = mid - 1;
        }
        return -1;
    }
}
```
</details>

#### 153. Find Minimum in Rotated Sorted Array
The array was sorted ascending (distinct values) and rotated. Find the minimum in O(log n). What is the answer for `[4,5,6,7,0,1,2]`? ([LeetCode 153](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Compare `mid` with the right end. If `nums[mid] > nums[hi]` the minimum is to the right of `mid`. Otherwise `mid` could be the minimum, so keep it with `hi = mid`. The loop is `lo < hi` and ends when they meet. O(log n) time, O(1) space. Answer: 0. Edge: an array that is not rotated keeps `hi` moving left until it returns `nums[0]`. This code needs distinct values; duplicates need `hi--` in the equal case and degrade to O(n) in the worst case.

```java
class Solution {
    public int findMin(int[] nums) {
        int lo = 0, hi = nums.length - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] > nums[hi]) lo = mid + 1;
            else hi = mid;
        }
        return nums[lo];
    }
}
```
</details>

#### 875. Koko Eating Bananas
Piles of bananas, `h` hours. Koko eats up to `k` bananas from one pile per hour. Find the smallest `k` that finishes within `h` hours. What is `k` for `piles = [3,6,7,11]`, `h = 8`? ([LeetCode 875](https://leetcode.com/problems/koko-eating-bananas/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Binary search on the answer. A speed that works implies every faster speed works (monotonic), so find the smallest working speed between 1 and the largest pile. The check sums `ceil(pile / k)` hours. O(n log max) time, O(1) space. Answer: 4. Use a `long` for the hour total, because many large piles with a small speed can exceed `int`.

```java
class Solution {
    public int minEatingSpeed(int[] piles, int h) {
        int lo = 1, hi = 0;
        for (int p : piles) hi = Math.max(hi, p);
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            long hours = 0;
            for (int p : piles) hours += (p + mid - 1) / mid;      // ceil(p / mid)
            if (hours <= h) hi = mid; else lo = mid + 1;
        }
        return lo;
    }
}
```
</details>

**Practice:** [LeetCode patterns, section 5](04-leetcode/patterns-tracker.md).
