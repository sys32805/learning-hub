# Sliding window

**Idea:** Keep a window of size `k` (or growing/shrinking) and slide it across the array — usually O(n).

**Your folder:** [slidingWindow](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/concepts/slidingWindow)

---

## Max sum of subarray of size k (your code)

```java
package rohit.slidingWindow;

public class maxSumSubArray {
  public static void main(String[] args){
    int a[] = new int[] { -1, -2, -3, -4};
    int k = 3;
    int sum = 0;
    int maxSum = 0;

    // first window
    for (int i = 0; i < k; i++) {
      sum = sum + a[i];
    }
    maxSum = sum;

    // slide: add right, remove left
    for(int j = k ; j < a.length ; j++){
      sum += a[j];
      sum -= a[j-k];
      maxSum = Math.max(maxSum, sum);
    }
    System.err.println(maxSum);
  }
}
```

---

## Other files in your folder

| File | GitHub |
|------|--------|
| `smallestSubarray.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/concepts/slidingWindow/smallestSubarray.java) |
| `LongestSubstringWithoutRepeatingCharacters.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/concepts/slidingWindow/LongestSubstringWithoutRepeatingCharacters.java) |
| `FrequencyOfMostFrequentElement.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/concepts/slidingWindow/FrequencyOfMostFrequentElement.java) |

[Concepts home](03-dsa-and-interview/concepts/README.md) · [Strings algorithms](03-dsa-and-interview/algorithms/strings.md)

---

## Deep dive: two window types and a template

### Fixed size window (size k)
Add the new element, drop the one leaving, update the answer. Examples: maximum sum of k elements, averages, permutation in string (window equals length of pattern).

### Variable size window
```java
int left = 0, best = 0;
for (int right = 0; right < n; right++) {
    add(a[right]);                              // include the new element in the window state
    while (!valid()) {                          // shrink until valid again
        remove(a[left]);
        left++;
    }
    best = Math.max(best, right - left + 1);    // longest valid window
}
```
- **Longest** window with a property: shrink only while invalid, record after.
- **Shortest** window that satisfies a property (minimum window substring): shrink while still valid and record inside the loop.
- **Count** subarrays: `atMost(k) - atMost(k - 1)` gives "exactly k".

### Window state
| Problem | State |
|---------|-------|
| Distinct characters, no repeats | `Set` or `last index` map |
| At most k distinct | `HashMap<char, count>` and its size |
| Anagram or permutation | Count array and a matched counter |
| Sum >= target | Running sum (positive numbers only) |
| Max in each window | Monotonic deque ([Stack and queue](03-dsa-and-interview/algorithms/stack-queue.md)) |

### When sliding window does not work
Arrays with **negative numbers** and a sum condition break the "shrink to fix" logic. Use prefix sums with a hash map ([Arrays](03-dsa-and-interview/algorithms/arrays.md)).

### Example: minimum window substring (skeleton)
```java
String minWindow(String s, String t) {
    int[] need = new int[128];
    for (char c : t.toCharArray()) need[c]++;
    int missing = t.length(), left = 0, bestStart = 0, bestLen = Integer.MAX_VALUE;
    for (int right = 0; right < s.length(); right++) {
        if (need[s.charAt(right)]-- > 0) missing--;
        while (missing == 0) {                                    // window valid: try to shrink
            if (right - left + 1 < bestLen) { bestLen = right - left + 1; bestStart = left; }
            if (++need[s.charAt(left++)] > 0) missing++;
        }
    }
    return bestLen == Integer.MAX_VALUE ? "" : s.substring(bestStart, bestStart + bestLen);
}
```
O(n) time because each pointer moves at most n steps.

**Practice:** [LeetCode patterns, section 3](04-leetcode/patterns-tracker.md).
