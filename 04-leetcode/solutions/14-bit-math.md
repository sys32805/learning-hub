# Solutions: bit manipulation and math

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Greedy and intervals](04-leetcode/solutions/13-greedy-intervals.md) | [My solutions](04-leetcode/solutions/00-my-solutions.md)

Problem 268 (Missing Number) is in [my solutions](04-leetcode/solutions/00-my-solutions.md). This page answers the other four rows. Code is LeetCode style and was compiled and run on JDK 25.

**Pattern cue for the whole section:** "appears twice except one" or "count set bits" suggests XOR and bit tricks. XOR rules: `x ^ x = 0` and `x ^ 0 = x`, and it is commutative. `n & (n - 1)` clears the lowest set bit.

### 136. Single Number
**Cue:** every number appears twice except one. XOR cancels the pairs.
**Brute force:** a hash map of counts, O(n) time and O(n) space. **Optimal:** O(n) time, O(1) space.
```java
class Solution {
    public int singleNumber(int[] nums) {
        int x = 0;
        for (int n : nums) x ^= n;
        return x;
    }
}
```
**Dry run:** `[4,1,2,1,2]`: `4 ^ 1 ^ 2 ^ 1 ^ 2 = 4`.
[LeetCode 136](https://leetcode.com/problems/single-number/)

### 191. Number of 1 Bits
**Cue:** count set bits. `n & (n - 1)` removes the lowest set bit, so the loop runs once per set bit.
**Brute force:** test all 32 bits, O(32). **Optimal:** O(k) for k set bits, O(1) space. In real code `Integer.bitCount(n)` does this.
```java
class Solution {
    public int hammingWeight(int n) {
        int count = 0;
        while (n != 0) { n &= n - 1; count++; }
        return count;
    }
}
```
It works for negative `int` values too, since the loop uses `!= 0` and not `> 0`.
**Dry run:** `n = 11` (binary `1011`). `1011 & 1010 = 1010`, then `1010 & 1001 = 1000`, then `1000 & 0111 = 0`. Three iterations, answer 3.
[LeetCode 191](https://leetcode.com/problems/number-of-1-bits/)

### 338. Counting Bits
**Cue:** the bit count of `i` is the count of `i / 2` plus its last bit.
**Brute force:** count bits of each number, O(n log n). **Optimal:** DP, O(n) time, O(n) for the output.
```java
class Solution {
    public int[] countBits(int n) {
        int[] dp = new int[n + 1];
        for (int i = 1; i <= n; i++) dp[i] = dp[i >> 1] + (i & 1);
        return dp;
    }
}
```
**Dry run:** `n = 5` gives `[0,1,1,2,1,2]`. For example `dp[5] = dp[2] + 1 = 2`, since 5 is `101`.
[LeetCode 338](https://leetcode.com/problems/counting-bits/)

### 50. Pow(x, n)
**Cue:** fast exponentiation. Square the base and halve the exponent, multiplying into the result when the current bit of the exponent is 1.
**Brute force:** multiply n times, O(n). **Optimal:** O(log n) time, O(1) space.
```java
class Solution {
    public double myPow(double x, int n) {
        long e = n;                                 // long: -Integer.MIN_VALUE does not fit in an int
        if (e < 0) { x = 1 / x; e = -e; }
        double result = 1;
        while (e > 0) {
            if ((e & 1) == 1) result *= x;
            x *= x;
            e >>= 1;
        }
        return result;
    }
}
```
**Dry run:** `x=2, n=10` (binary `1010`). Bit 0 is 0, then x=4. Bit 1 is 1, result 4, x=16. Bit 2 is 0, x=256. Bit 3 is 1, result 1024. For `n=-2`, `x` becomes 0.5 and the result is 0.25.
[LeetCode 50](https://leetcode.com/problems/powx-n/)
