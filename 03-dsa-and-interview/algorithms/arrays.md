# Arrays (interview)

**Goal:** two pointers, prefix sums, kadane, Dutch flag, stock buy/sell, merge intervals thinking.

**Package:** [com.interview.array](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/array) (76 files)

## Patterns to master

```java
// Two pointers (sorted array)
int lo = 0, hi = a.length - 1;
while (lo < hi) {
  int sum = a[lo] + a[hi];
  if (sum == target) { /* found */ break; }
  if (sum < target) lo++; else hi--;
}

// Kadane — max subarray sum
int best = a[0], cur = a[0];
for (int i = 1; i < a.length; i++) {
  cur = Math.max(a[i], cur + a[i]);
  best = Math.max(best, cur);
}
```

## Start with these files

| File | Why | GitHub |
|------|-----|--------|
| `BuySellStockProfit.java` | Classic DP / greed | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/array/BuySellStockProfit.java) |
| `FirstPositiveMissing.java` | Index-as-hash trick | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/array/FirstPositiveMissing.java) |
| `FourSum.java` | k-sum / two pointers | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/array/FourSum.java) |
| `DuplicateNumberDetection.java` | Cycle / set | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/array/DuplicateNumberDetection.java) |
| `CommonThreeSortedArray.java` | Multi-pointer | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/array/CommonThreeSortedArray.java) |
| `ChunkMerge.java` | Merge intervals style | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/array/ChunkMerge.java) |

## Related on site

- Concepts: [data-structures.md](03-dsa-and-interview/concepts/data-structures.md)  
- LeetCode: [problems](04-leetcode/Leetcode/README.md)  
- Next topic: [strings.md](03-dsa-and-interview/algorithms/strings.md)

---

## Deep dive: array and hashing patterns

### Pattern chooser
| Clue | Pattern | Key idea |
|------|---------|----------|
| "Two numbers that add to target" (unsorted) | HashMap | store `value -> index`, look up `target - x` |
| Sorted input, pair or triple | Two pointers | move the pointer that improves the sum |
| "Subarray sum equals k" (negatives allowed) | Prefix sum + HashMap | count of earlier prefix = `current - k` |
| "Contiguous subarray, positive numbers" | Sliding window | grow right, shrink left |
| "Product except self" | Prefix and suffix arrays | no division, O(1) extra space with two passes |
| "In-place, O(1) space, values in 1..n" | Index as hash | use sign or swap to place value `v` at index `v-1` |
| "Duplicate / missing number" | XOR, sum formula, cyclic sort, Floyd | pick by constraints |
| "Sort colours", partition | Dutch national flag | three pointers lo, mid, hi |
| "Majority element" | Boyer-Moore voting | O(n) time, O(1) space |
| "Max subarray" | Kadane | `cur = max(x, cur + x)` |
| "Merge sorted arrays in place" | Fill from the back | no overwrite |

### Prefix sum + hash map
```java
int subarraySum(int[] nums, int k) {
    Map<Integer, Integer> seen = new HashMap<>();
    seen.put(0, 1);                                  // empty prefix
    int sum = 0, count = 0;
    for (int x : nums) {
        sum += x;
        count += seen.getOrDefault(sum - k, 0);
        seen.merge(sum, 1, Integer::sum);
    }
    return count;
}
```

### Kadane
```java
int maxSubArray(int[] a) {
    int cur = a[0], best = a[0];
    for (int i = 1; i < a.length; i++) {
        cur = Math.max(a[i], cur + a[i]);
        best = Math.max(best, cur);
    }
    return best;
}
```

### Product of array except self
```java
int[] productExceptSelf(int[] a) {
    int n = a.length;
    int[] res = new int[n];
    res[0] = 1;
    for (int i = 1; i < n; i++) res[i] = res[i - 1] * a[i - 1];     // prefix products
    int suffix = 1;
    for (int i = n - 1; i >= 0; i--) { res[i] *= suffix; suffix *= a[i]; }
    return res;
}
```

### Cyclic sort for "first missing positive" style problems
```java
for (int i = 0; i < n; i++)
    while (nums[i] > 0 && nums[i] <= n && nums[nums[i] - 1] != nums[i])
        swap(nums, i, nums[i] - 1);
for (int i = 0; i < n; i++) if (nums[i] != i + 1) return i + 1;
return n + 1;
```

### Always check
- Empty array, one element, all equal, negatives, zeros, overflow (`long` for sums).
- Can you modify the input? Are duplicates possible? Is it sorted?
- State complexity: time and extra space, and say what the brute force was.

### Sorting facts to know
- `Arrays.sort(int[])` uses dual-pivot quicksort (not stable, O(n log n) average). `Arrays.sort(Object[])` and `Collections.sort` use TimSort (stable, O(n log n) worst case).
- Counting sort or bucket sort gives O(n + k) when values are in a small range.
- Quickselect finds the k-th element in O(n) average.
- Sorting with a comparator: use `Integer.compare(a, b)`, never `a - b` (overflow).

## Practice: cover the answer, then check
Try each problem on paper first. Say the approach and the complexity out loud, then open the answer. Full written solutions for more array problems: [arrays and hashing](04-leetcode/solutions/01-arrays-hashing.md), [two pointers](04-leetcode/solutions/02-two-pointers.md). Code is LeetCode style and was compiled and run on JDK 25.

#### 53. Maximum Subarray
Find the contiguous subarray with the largest sum and return that sum. What is the answer for `[-2,1,-3,4,-1,2,1,-5,4]`, and for `[-3,-1]`? ([LeetCode 53](https://leetcode.com/problems/maximum-subarray/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Kadane's algorithm. At each element, either extend the previous run or start a new run here. Keep the best seen. O(n) time, O(1) space. The first input gives 6 (subarray `[4,-1,2,1]`). The second gives -1, which is why `best` starts at `nums[0]` and not at 0 (an all-negative array must still return its largest element).

```java
class Solution {
    public int maxSubArray(int[] nums) {
        int cur = nums[0], best = nums[0];
        for (int i = 1; i < nums.length; i++) {
            cur = Math.max(nums[i], cur + nums[i]);        // extend the run or restart here
            best = Math.max(best, cur);
        }
        return best;
    }
}
```
</details>

#### 88. Merge Sorted Array
`nums1` has `m` real values followed by `n` zeros of spare room. Merge sorted `nums2` into it in place. What is the result for `nums1 = [1,2,3,0,0,0]`, `m = 3`, `nums2 = [2,5,6]`, `n = 3`? ([LeetCode 88](https://leetcode.com/problems/merge-sorted-array/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Fill from the back so nothing unread is overwritten: the largest remaining value goes to the last free slot. O(m + n) time, O(1) space. Result: `[1,2,2,3,5,6]`. When `nums2` runs out the rest of `nums1` is already in place, so the loop only runs while `j >= 0`. Edge: `m = 0` copies all of `nums2`.

```java
class Solution {
    public void merge(int[] nums1, int m, int[] nums2, int n) {
        int i = m - 1, j = n - 1, k = m + n - 1;
        while (j >= 0) {
            if (i >= 0 && nums1[i] > nums2[j]) nums1[k--] = nums1[i--];
            else nums1[k--] = nums2[j--];
        }
    }
}
```
</details>

#### 283. Move Zeroes
Move all zeros to the end in place, keeping the order of the other values. What does `[0,1,0,3,12]` become? ([LeetCode 283](https://leetcode.com/problems/move-zeroes/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Two pointers: `w` marks where the next non-zero belongs, `r` scans. Swap each non-zero into place. One pass, O(n) time, O(1) space, and the minimum number of writes if you only write when `w != r`. Result: `[1,3,12,0,0]`. An all-zero or all-non-zero array works unchanged.

```java
class Solution {
    public void moveZeroes(int[] nums) {
        int w = 0;
        for (int r = 0; r < nums.length; r++) {
            if (nums[r] != 0) {
                int t = nums[w]; nums[w] = nums[r]; nums[r] = t;
                w++;
            }
        }
    }
}
```
</details>

**Practice:** [LeetCode patterns, sections 1 and 2](04-leetcode/patterns-tracker.md).
