# Solutions: arrays and hashing

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [LeetCode home](04-leetcode/README.md) | **Next:** [Two pointers](04-leetcode/solutions/02-two-pointers.md)

How to use this page: read the problem name, try it for 20 minutes, then open the solution. Each entry has a recognition cue, the brute force, the optimal approach with complexity, Java code (class `Solution`, LeetCode style, needs `import java.util.*;`) and one edge-case dry run. Code was compiled and run on JDK 25 with sample inputs.

**Pattern cue for the whole section:** "have I seen this value before?", "count of something", "group by a key" means a `HashMap` or `HashSet`. Needing an answer in O(n) when the brute force is O(n²) is the usual trigger.

### 1. Two Sum
**Cue:** find a pair with a given sum in an unsorted array, and return indices. Sorting would lose the indices, so use a map.
**Brute force:** two nested loops, O(n²) time, O(1) space. **Optimal:** one pass with `value -> index`, O(n) time, O(n) space.
```java
class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();      // value -> index
        for (int i = 0; i < nums.length; i++) {
            Integer j = seen.get(target - nums[i]);        // look up BEFORE storing, so an element is not paired with itself
            if (j != null) return new int[] { j, i };
            seen.put(nums[i], i);
        }
        return new int[0];
    }
}
```
**Dry run, duplicates:** `nums = [3,3]`, `target = 6`. i=0: need 3, map empty, store `3->0`. i=1: need 3, found index 0, return `[0,1]`.
[LeetCode 1](https://leetcode.com/problems/two-sum/)

### 217. Contains Duplicate
**Cue:** "does any value appear twice". My own solution (HashSet) is in [my solutions](04-leetcode/solutions/00-my-solutions.md?id=_0217-contains-duplicate).
**Brute force:** O(n²). **Sort:** O(n log n), O(1) extra. **Optimal:** HashSet, O(n) time, O(n) space.
**Dry run:** `[1,2,3,1]`: the set holds 1, 2, 3, then `add(1)` fails, so return true.
[LeetCode 217](https://leetcode.com/problems/contains-duplicate/)

### 242. Valid Anagram
**Cue:** "same letters, same counts" means compare frequency counts.
**Brute force:** sort both strings and compare, O(n log n). **Optimal:** one 26-slot counter, O(n) time, O(1) space.
```java
class Solution {
    public boolean isAnagram(String s, String t) {
        if (s.length() != t.length()) return false;
        int[] cnt = new int[26];                           // lowercase English letters only
        for (int i = 0; i < s.length(); i++) {
            cnt[s.charAt(i) - 'a']++;
            cnt[t.charAt(i) - 'a']--;
        }
        for (int c : cnt) if (c != 0) return false;
        return true;
    }
}
```
**Dry run:** `s = "ab"`, `t = "a"`: lengths differ, return false at once. For Unicode input, replace the array with a `HashMap<Character,Integer>` (or count code points).
[LeetCode 242](https://leetcode.com/problems/valid-anagram/)

### 49. Group Anagrams
**Cue:** "group by a canonical key". Two words are anagrams exactly when their sorted letters are equal.
**Brute force:** compare every pair, O(n² · k). **Optimal:** map from sorted-letters key to list, O(n · k log k) time, where k is the longest word. A 26-count string as the key gives O(n · k).
```java
class Solution {
    public List<List<String>> groupAnagrams(String[] strs) {
        Map<String, List<String>> groups = new HashMap<>();
        for (String s : strs) {
            char[] c = s.toCharArray();
            Arrays.sort(c);
            groups.computeIfAbsent(new String(c), key -> new ArrayList<>()).add(s);
        }
        return new ArrayList<>(groups.values());
    }
}
```
**Dry run, empty string:** `[""]`: the key is `""`, one group `[""]`, result `[[""]]`.
[LeetCode 49](https://leetcode.com/problems/group-anagrams/)

### 347. Top K Frequent Elements
**Cue:** "top k by count" means count first, then pick. Heap gives O(n log k). Because a count is at most n, bucket sort gives O(n).
**Brute force:** count, sort entries by count, O(n log n). **Optimal:** bucket by frequency, O(n) time, O(n) space.
```java
class Solution {
    public int[] topKFrequent(int[] nums, int k) {
        Map<Integer, Integer> freq = new HashMap<>();
        for (int x : nums) freq.merge(x, 1, Integer::sum);
        List<List<Integer>> bucket = new ArrayList<>();    // index = frequency
        for (int i = 0; i <= nums.length; i++) bucket.add(new ArrayList<>());
        for (Map.Entry<Integer, Integer> e : freq.entrySet()) bucket.get(e.getValue()).add(e.getKey());
        int[] res = new int[k];
        int idx = 0;
        for (int f = nums.length; f > 0 && idx < k; f--)
            for (int x : bucket.get(f)) {
                if (idx == k) break;
                res[idx++] = x;
            }
        return res;
    }
}
```
**Dry run, all equal:** `nums = [1,1,1]`, `k = 1`: freq `{1:3}`, bucket[3] = [1], result `[1]`.
[LeetCode 347](https://leetcode.com/problems/top-k-frequent-elements/)

### 238. Product of Array Except Self
**Cue:** "product of everything except me, no division" means prefix product times suffix product.
**Brute force:** for each i multiply the others, O(n²). **Optimal:** two passes, O(n) time, O(1) extra space (the output array does not count).
```java
class Solution {
    public int[] productExceptSelf(int[] nums) {
        int n = nums.length;
        int[] res = new int[n];
        res[0] = 1;
        for (int i = 1; i < n; i++) res[i] = res[i - 1] * nums[i - 1];   // res[i] = product of everything left of i
        int suffix = 1;
        for (int i = n - 1; i >= 0; i--) {
            res[i] *= suffix;                                            // times everything right of i
            suffix *= nums[i];
        }
        return res;
    }
}
```
**Dry run, zero:** `[1,0,3]`. Prefix pass gives `[1,1,0]`. Suffix pass: i=2: `res[2]=0*1=0`, suffix=3. i=1: `res[1]=1*3=3`, suffix=0. i=0: `res[0]=1*0=0`. Result `[0,3,0]`, correct.
[LeetCode 238](https://leetcode.com/problems/product-of-array-except-self/)

### 128. Longest Consecutive Sequence
**Cue:** "consecutive values, must be O(n)" rules out sorting. Put everything in a set and only start counting from a value with no left neighbour.
**Brute force:** sort and scan, O(n log n). **Optimal:** HashSet, O(n) time (each element is visited at most twice), O(n) space.
```java
class Solution {
    public int longestConsecutive(int[] nums) {
        Set<Integer> set = new HashSet<>();
        for (int x : nums) set.add(x);
        int best = 0;
        for (int x : set) {                                // iterate the set, so duplicates are not repeated
            if (set.contains(x - 1)) continue;             // x is not the start of a run
            int len = 1;
            while (set.contains(x + len)) len++;
            best = Math.max(best, len);
        }
        return best;
    }
}
```
**Dry run:** `[100,4,200,1,3,2]`. Starts are 100, 200 and 1. From 1 the run is 1,2,3,4 so length 4. Answer 4. Empty array gives 0.
[LeetCode 128](https://leetcode.com/problems/longest-consecutive-sequence/)

### 560. Subarray Sum Equals K
**Cue:** "count subarrays with sum k" and negatives are allowed, so a sliding window fails. Use prefix sums: a subarray ending here has sum k when an earlier prefix equals `current - k`.
**Brute force:** all pairs, O(n²). **Optimal:** prefix sum plus `HashMap<prefix, count>`, O(n) time, O(n) space.
```java
class Solution {
    public int subarraySum(int[] nums, int k) {
        Map<Integer, Integer> seen = new HashMap<>();
        seen.put(0, 1);                                    // the empty prefix
        int sum = 0, count = 0;
        for (int x : nums) {
            sum += x;
            count += seen.getOrDefault(sum - k, 0);
            seen.merge(sum, 1, Integer::sum);
        }
        return count;
    }
}
```
**Dry run, zeros and negatives:** `[1,-1,0]`, `k = 0`. x=1: sum 1, look up 1 (none), store 1. x=-1: sum 0, look up 0 (count 1), count=1, store 0 twice. x=0: sum 0, look up 0 (count 2), count=3. The subarrays are `[1,-1]`, `[0]` and `[1,-1,0]`.
[LeetCode 560](https://leetcode.com/problems/subarray-sum-equals-k/)

### 36. Valid Sudoku
**Cue:** "no repeats in each row, column and 3x3 box" means one "seen" set per unit.
**Brute force:** re-scan the row, column and box for every cell, O(81 · 27). **Optimal:** one pass with three boolean tables, O(81) = O(1).
```java
class Solution {
    public boolean isValidSudoku(char[][] board) {
        boolean[][] row = new boolean[9][9], col = new boolean[9][9], box = new boolean[9][9];
        for (int r = 0; r < 9; r++) {
            for (int c = 0; c < 9; c++) {
                char ch = board[r][c];
                if (ch == '.') continue;
                int d = ch - '1';                          // digit 1..9 -> 0..8
                int b = (r / 3) * 3 + c / 3;               // which 3x3 box
                if (row[r][d] || col[c][d] || box[b][d]) return false;
                row[r][d] = col[c][d] = box[b][d] = true;
            }
        }
        return true;
    }
}
```
**Dry run:** two `5`s in row 0 at columns 0 and 3: the second `5` finds `row[0][4]` already true and returns false. The board only needs to be valid so far, not solvable.
[LeetCode 36](https://leetcode.com/problems/valid-sudoku/)

### 41. First Missing Positive
**Cue:** "smallest missing positive, O(n) time and O(1) space". The answer is in `1..n+1`, so use the array itself as the hash: put value `v` at index `v-1`.
**Brute force:** put everything in a set and test 1, 2, 3, ..., O(n) time, O(n) space. **Optimal:** cyclic sort, O(n) time (each swap places one value for good), O(1) space.
```java
class Solution {
    public int firstMissingPositive(int[] nums) {
        int n = nums.length;
        for (int i = 0; i < n; i++) {
            while (nums[i] > 0 && nums[i] <= n && nums[nums[i] - 1] != nums[i]) {
                int j = nums[i] - 1;                       // target slot for this value
                int t = nums[j];
                nums[j] = nums[i];
                nums[i] = t;
            }
        }
        for (int i = 0; i < n; i++) if (nums[i] != i + 1) return i + 1;
        return n + 1;
    }
}
```
**Dry run, duplicates:** `[1,1]`. i=0: value 1 is at its slot. i=1: value 1, slot 0 already holds 1, so the `!=` check stops the loop (without it this would loop forever). Scan: index 1 holds 1, not 2, so return 2.
[LeetCode 41](https://leetcode.com/problems/first-missing-positive/)
