# Solutions: two pointers

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Arrays and hashing](04-leetcode/solutions/01-arrays-hashing.md) | **Next:** [Sliding window](04-leetcode/solutions/03-sliding-window.md)

Format and conventions are the same as on the first solutions page: try for 20 minutes, then read. Code is LeetCode style (`class Solution`, `import java.util.*;` assumed) and was compiled and run on JDK 25.

**Pattern cue for the whole section:** sorted input (or sortable) plus "pair, triple or pair-with-condition" means two pointers moving toward each other. Also used for in-place partitioning (`75`) and for "compare from both ends" (`125`).

### 125. Valid Palindrome
**Cue:** "ignore non-alphanumeric, compare from both ends".
**Brute force:** build a cleaned, reversed copy and compare, O(n) time, O(n) space. **Optimal:** two pointers skipping junk, O(n) time, O(1) space.
```java
class Solution {
    public boolean isPalindrome(String s) {
        int i = 0, j = s.length() - 1;
        while (i < j) {
            while (i < j && !Character.isLetterOrDigit(s.charAt(i))) i++;
            while (i < j && !Character.isLetterOrDigit(s.charAt(j))) j--;
            if (Character.toLowerCase(s.charAt(i)) != Character.toLowerCase(s.charAt(j))) return false;
            i++;
            j--;
        }
        return true;
    }
}
```
**Dry run, only punctuation:** `".,"`. Both inner loops run until `i == j`, the outer loop then ends, return true (an empty cleaned string is a palindrome).
[LeetCode 125](https://leetcode.com/problems/valid-palindrome/)

### 167. Two Sum II (sorted input)
**Cue:** sorted array plus pair sum means two pointers. My own solution is in [my solutions](04-leetcode/solutions/00-my-solutions.md?id=_0167-two-sum-ii-input-array-is-sorted).
**Brute force:** O(n²). **Optimal:** `lo` and `hi`, move the one that improves the sum, O(n) time, O(1) space.
**Dry run:** `[2,7,11,15]`, target 9: 2+15=17 too big, move `hi`; 2+11=13 too big, move `hi`; 2+7=9, return indices 1 and 2.
[LeetCode 167](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/)

### 15. 3Sum
**Cue:** "all unique triples that sum to 0". Sort, fix one number, run two pointers on the rest, skip duplicates.
**Brute force:** three loops plus a set to remove duplicates, O(n³). **Optimal:** sort then two pointers, O(n²) time, O(1) extra space beyond the output (sorting aside).
```java
class Solution {
    public List<List<Integer>> threeSum(int[] nums) {
        Arrays.sort(nums);
        List<List<Integer>> res = new ArrayList<>();
        for (int i = 0; i < nums.length - 2; i++) {
            if (nums[i] > 0) break;                        // all remaining are positive, no sum of 0
            if (i > 0 && nums[i] == nums[i - 1]) continue; // skip duplicate first number
            int lo = i + 1, hi = nums.length - 1;
            while (lo < hi) {
                int sum = nums[i] + nums[lo] + nums[hi];
                if (sum < 0) lo++;
                else if (sum > 0) hi--;
                else {
                    res.add(List.of(nums[i], nums[lo], nums[hi]));
                    lo++;
                    hi--;
                    while (lo < hi && nums[lo] == nums[lo - 1]) lo++;   // skip duplicates on both sides
                    while (lo < hi && nums[hi] == nums[hi + 1]) hi--;
                }
            }
        }
        return res;
    }
}
```
**Dry run, all zeros:** `[0,0,0,0]`. i=0: lo=1, hi=3, sum 0, add `[0,0,0]`, lo=2, hi=2, loop ends. i=1: equals previous, skipped. Result `[[0,0,0]]`, no duplicate.
[LeetCode 15](https://leetcode.com/problems/3sum/)

### 11. Container With Most Water
**Cue:** maximise `width * min(height)` over pairs. Start with the widest pair, then move the shorter side, because moving the taller side can only shrink the area.
**Brute force:** all pairs, O(n²). **Optimal:** two pointers, O(n) time, O(1) space.
```java
class Solution {
    public int maxArea(int[] height) {
        int i = 0, j = height.length - 1, best = 0;
        while (i < j) {
            best = Math.max(best, (j - i) * Math.min(height[i], height[j]));
            if (height[i] < height[j]) i++; else j--;
        }
        return best;
    }
}
```
**Dry run, two bars:** `[1,1]`: area `1 * 1 = 1`, pointers meet, return 1.
[LeetCode 11](https://leetcode.com/problems/container-with-most-water/)

### 42. Trapping Rain Water (hard)
**Cue:** water above a bar is `min(leftMax, rightMax) - height`. Two pointers let you know which side is the limiting one without storing prefix arrays.
**Brute force:** for each bar scan both sides, O(n²). **Prefix arrays:** O(n) time, O(n) space. **Optimal:** two pointers, O(n) time, O(1) space.
```java
class Solution {
    public int trap(int[] height) {
        int l = 0, r = height.length - 1, leftMax = 0, rightMax = 0, water = 0;
        while (l < r) {
            if (height[l] < height[r]) {                   // the left side is the limit, the right has something taller
                leftMax = Math.max(leftMax, height[l]);
                water += leftMax - height[l];
                l++;
            } else {
                rightMax = Math.max(rightMax, height[r]);
                water += rightMax - height[r];
                r--;
            }
        }
        return water;
    }
}
```
**Dry run:** `[2,0,2]`. l=0, r=2: heights equal, take the right branch: rightMax 2, water 0, r=1. l=0, r=1: height[0]=2 is not less than height[1]=0, so right branch: rightMax stays 2, water += 2-0 = 2, r=0. Loop ends, return 2.
[LeetCode 42](https://leetcode.com/problems/trapping-rain-water/)

### 75. Sort Colors
**Cue:** values from a tiny set (0, 1, 2), sort in place in one pass. This is the Dutch national flag.
**Brute force:** `Arrays.sort`, O(n log n). **Counting:** two passes, O(n). **Optimal:** three pointers, one pass, O(n) time, O(1) space.
```java
class Solution {
    public void sortColors(int[] nums) {
        int lo = 0, mid = 0, hi = nums.length - 1;         // [0, lo) = 0s, [lo, mid) = 1s, (hi, end] = 2s
        while (mid <= hi) {
            if (nums[mid] == 0) {
                int t = nums[lo]; nums[lo] = nums[mid]; nums[mid] = t;
                lo++;
                mid++;
            } else if (nums[mid] == 1) {
                mid++;
            } else {
                int t = nums[hi]; nums[hi] = nums[mid]; nums[mid] = t;
                hi--;                                      // do not advance mid: the swapped-in value is unchecked
            }
        }
    }
}
```
**Dry run:** `[2,0,1]`. mid=0 is 2: swap with hi, array `[1,0,2]`, hi=1. mid=0 is 1: mid=1. mid=1 is 0: swap with lo (index 0), array `[0,1,2]`, lo=1, mid=2. mid > hi, done.
[LeetCode 75](https://leetcode.com/problems/sort-colors/)
