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

**Practice:** [LeetCode patterns, section 5](04-leetcode/patterns-tracker.md).
