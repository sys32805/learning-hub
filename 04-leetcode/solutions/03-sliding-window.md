# Solutions: sliding window

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Two pointers](04-leetcode/solutions/02-two-pointers.md) | [Theory: sliding window](03-dsa-and-interview/concepts/sliding-window.md)

Same format as the earlier solutions pages. Code is LeetCode style (`class Solution`, `import java.util.*;` assumed) and was compiled and run on JDK 25.

**Pattern cue for the whole section:** "longest or shortest contiguous substring or subarray with a property", or "every window of size k". Grow `right`, and shrink `left` while the window is invalid. This needs the property to be monotonic (shrinking never makes an invalid window valid, growing never makes a valid one invalid). With negative numbers and a target sum it breaks, use prefix sums instead (see problem 560).

### 121. Best Time to Buy and Sell Stock
**Cue:** one buy before one sell, maximise the difference. Track the cheapest price so far.
**Brute force:** all pairs, O(n²). **Optimal:** one pass, O(n) time, O(1) space.
```java
class Solution {
    public int maxProfit(int[] prices) {
        int minPrice = Integer.MAX_VALUE, best = 0;
        for (int p : prices) {
            minPrice = Math.min(minPrice, p);
            best = Math.max(best, p - minPrice);
        }
        return best;
    }
}
```
**Dry run, falling prices:** `[7,6,4,3,1]`: every `p - minPrice` is 0, so the answer is 0 (do not trade).
[LeetCode 121](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/)

### 3. Longest Substring Without Repeating Characters
**Cue:** "longest substring with all distinct characters". The window is valid while it has no repeat, so remember the last index of each character and jump `start` past a repeat.
**Brute force:** check every substring, O(n³) or O(n²) with a set. **Optimal:** one pass, O(n) time, O(min(n, alphabet)) space.
```java
class Solution {
    public int lengthOfLongestSubstring(String s) {
        Map<Character, Integer> last = new HashMap<>();
        int start = 0, best = 0;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            Integer prev = last.get(c);
            if (prev != null && prev >= start) start = prev + 1;   // only count a repeat inside the current window
            last.put(c, i);
            best = Math.max(best, i - start + 1);
        }
        return best;
    }
}
```
**Dry run, repeat outside the window:** `"abba"`. i=0 'a': window "a". i=1 'b': window "ab", best 2. i=2 'b': prev 1 >= start 0, start=2. i=3 'a': prev 0 < start 2, so ignore it (without the `prev >= start` check start would move back to 1), window "ba", best stays 2. Answer 2.
[LeetCode 3](https://leetcode.com/problems/longest-substring-without-repeating-characters/)

### 424. Longest Repeating Character Replacement
**Cue:** "longest window you can make uniform with at most k replacements". A window is valid when `length - (count of most frequent letter) <= k`.
**Brute force:** every substring with a count, O(n²). **Optimal:** one pass, O(n) time, O(26) space.
```java
class Solution {
    public int characterReplacement(String s, int k) {
        int[] cnt = new int[26];                           // uppercase English letters
        int left = 0, maxFreq = 0, best = 0;
        for (int right = 0; right < s.length(); right++) {
            maxFreq = Math.max(maxFreq, ++cnt[s.charAt(right) - 'A']);
            while (right - left + 1 - maxFreq > k) {       // too many replacements needed: shrink
                cnt[s.charAt(left) - 'A']--;
                left++;
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}
```
`maxFreq` is never decreased when the window shrinks. That is safe: the window can only grow past its best size when `maxFreq` really increases, so a stale larger value never produces a wrong larger answer.
**Dry run:** `"AABABBA"`, `k = 1`. The window `"AABA"` (after 4 chars, maxFreq 3, need 1 replacement) is valid with length 4. At `"AABAB"` maxFreq stays 3, needs 2, shrink to length 4. At the end the best is 4.
[LeetCode 424](https://leetcode.com/problems/longest-repeating-character-replacement/)

### 567. Permutation in String
**Cue:** "does `s2` contain a permutation of `s1`" means a fixed-size window of length `s1.length()` whose letter counts equal `s1`'s.
**Brute force:** sort every window, O(n · m log m). **Optimal:** slide a fixed window and compare two 26-slot arrays, O(26 · n) = O(n) time, O(1) space.
```java
class Solution {
    public boolean checkInclusion(String s1, String s2) {
        int m = s1.length(), n = s2.length();
        if (m > n) return false;
        int[] need = new int[26], win = new int[26];
        for (int i = 0; i < m; i++) {
            need[s1.charAt(i) - 'a']++;
            win[s2.charAt(i) - 'a']++;
        }
        if (Arrays.equals(need, win)) return true;
        for (int i = m; i < n; i++) {
            win[s2.charAt(i) - 'a']++;                     // add the new right char
            win[s2.charAt(i - m) - 'a']--;                 // drop the old left char
            if (Arrays.equals(need, win)) return true;
        }
        return false;
    }
}
```
**Dry run, pattern longer than text:** `s1 = "ab"`, `s2 = "a"`: `m > n`, return false before indexing.
[LeetCode 567](https://leetcode.com/problems/permutation-in-string/)

### 76. Minimum Window Substring (hard)
**Cue:** "shortest window containing all characters of t, with multiplicity". Expand until valid, then shrink as far as possible, record, repeat.
**Brute force:** every substring, O(n² · m). **Optimal:** two pointers with a `missing` counter, O(n + m) time, O(1) space.
```java
class Solution {
    public String minWindow(String s, String t) {
        if (s.length() < t.length()) return "";
        int[] need = new int[128];                         // ASCII
        for (char c : t.toCharArray()) need[c]++;
        int missing = t.length();                          // characters still needed
        int bestStart = 0, bestLen = Integer.MAX_VALUE, left = 0;
        for (int right = 0; right < s.length(); right++) {
            if (need[s.charAt(right)]-- > 0) missing--;    // the count goes negative for surplus characters
            while (missing == 0) {                         // window is valid: try to shrink
                if (right - left + 1 < bestLen) {
                    bestLen = right - left + 1;
                    bestStart = left;
                }
                if (++need[s.charAt(left)] > 0) missing++; // we removed a needed character
                left++;
            }
        }
        return bestLen == Integer.MAX_VALUE ? "" : s.substring(bestStart, bestStart + bestLen);
    }
}
```
**Dry run:** `s = "ADOBECODEBANC"`, `t = "ABC"` gives `"BANC"`. Edge: `s = "a"`, `t = "aa"` returns `""` because `s` is shorter than `t`. Duplicates in `t` work because `need` holds counts.
[LeetCode 76](https://leetcode.com/problems/minimum-window-substring/)

### 239. Sliding Window Maximum (hard)
**Cue:** "maximum of every window of size k". A heap works in O(n log k). A monotonic deque of indices (values decreasing) gives O(n).
**Brute force:** scan each window, O(n · k). **Optimal:** deque, O(n) time (each index is pushed and popped once), O(k) space.
```java
class Solution {
    public int[] maxSlidingWindow(int[] nums, int k) {
        int n = nums.length;
        int[] res = new int[n - k + 1];
        Deque<Integer> dq = new ArrayDeque<>();            // indices, nums[] values in decreasing order
        for (int i = 0; i < n; i++) {
            while (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();       // index left the window
            while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) dq.pollLast(); // smaller values can never be a max
            dq.offerLast(i);
            if (i >= k - 1) res[i - k + 1] = nums[dq.peekFirst()];
        }
        return res;
    }
}
```
**Dry run:** `[1,3,-1,-3,5,3,6,7]`, `k = 3` gives `[3,3,5,5,6,7]`. Edge: `k = 1` returns the array itself, because each push first removes any `<=` value.
[LeetCode 239](https://leetcode.com/problems/sliding-window-maximum/)
