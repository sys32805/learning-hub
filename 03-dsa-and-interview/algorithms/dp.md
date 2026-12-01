# Dynamic programming (interview)

**Goal:** define state, transition, base case; 1D/2D DP; classic knapsack / LIS / coins / edit distance.

**Package:** [com.interview.dynamic](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/dynamic) (61 files)

## Pattern

```java
// Example: coin change (min coins) sketch
int[] dp = new int[amount + 1];
Arrays.fill(dp, amount + 1);
dp[0] = 0;
for (int a = 1; a <= amount; a++) {
  for (int c : coins) {
    if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
  }
}
```

## Start with these files

| File | GitHub |
|------|--------|
| `CoinChanging.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/dynamic/CoinChanging.java) |
| `CoinChangingMinimumCoin.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/dynamic/CoinChangingMinimumCoin.java) |
| `BitonicSequence.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/dynamic/BitonicSequence.java) |
| `BoxStacking.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/dynamic/BoxStacking.java) |
| `BurstBalloons.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/dynamic/BurstBalloons.java) |
| More classics | [folder](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/dynamic) |

## Related

- Recursion first: [concepts/recursion.md](03-dsa-and-interview/concepts/recursion.md)  
- Back to [Interview roadmap](03-dsa-and-interview/INTERVIEW-PREP.md)

---

## Deep dive: how to solve any DP problem

### Is it DP?
- You are asked for a count, a minimum, a maximum, or "is it possible".
- Choices at each step, and the same sub-situations repeat (overlapping subproblems).
- Brute force recursion is exponential.

### Five-step method
1. **State:** what minimal information describes the sub-problem? (index i, remaining capacity w, two indexes i and j)
2. **Choice / transition:** what can I do at this state, and which smaller states does it lead to?
3. **Base cases.**
4. **Order:** top-down with memo, or bottom-up in an order where dependencies are ready.
5. **Answer:** which state holds the final result?

Write the plain recursion first, then add a memo, then convert to a table, then compress space.

### Example: coin change (minimum coins)
```java
// top-down
int coinChange(int[] coins, int amount) {
    int[] memo = new int[amount + 1];
    Arrays.fill(memo, -2);                               // -2 = not computed
    return solve(coins, amount, memo);
}
int solve(int[] coins, int rem, int[] memo) {
    if (rem == 0) return 0;
    if (rem < 0) return -1;
    if (memo[rem] != -2) return memo[rem];
    int best = Integer.MAX_VALUE;
    for (int c : coins) {
        int sub = solve(coins, rem - c, memo);
        if (sub >= 0) best = Math.min(best, sub + 1);
    }
    return memo[rem] = (best == Integer.MAX_VALUE) ? -1 : best;
}

// bottom-up
int coinChangeBU(int[] coins, int amount) {
    int[] dp = new int[amount + 1];
    Arrays.fill(dp, amount + 1);                          // "infinity"
    dp[0] = 0;
    for (int a = 1; a <= amount; a++)
        for (int c : coins)
            if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    return dp[amount] > amount ? -1 : dp[amount];
}
```
O(amount * coins) time, O(amount) space.

### Families and their states
| Family | State | Examples |
|--------|-------|----------|
| 1D linear | `dp[i]` = best using first i items | climbing stairs, house robber, max subarray, word break |
| Knapsack | `dp[i][w]` or `dp[w]` | 0/1 knapsack, subset sum, partition equal subset, coin change, target sum |
| Two strings | `dp[i][j]` over prefixes | LCS, edit distance, distinct subsequences, regex match |
| Grid | `dp[r][c]` | unique paths, min path sum, maximal square |
| Subsequence | `dp[i]` = best ending at i | LIS (O(n^2), or O(n log n) with binary search) |
| Interval | `dp[l][r]` | burst balloons, palindrome partitioning |
| State machine | `dp[i][state]` | stock with cooldown, stock with fee |
| Bitmask | `dp[mask]` | travelling salesman for small n |

### Template: 0/1 knapsack in O(W) space
```java
int[] dp = new int[W + 1];
for (int i = 0; i < n; i++)
    for (int w = W; w >= wt[i]; w--)                      // go DOWN so each item is used once
        dp[w] = Math.max(dp[w], dp[w - wt[i]] + val[i]);
// unbounded (coin change ways): loop w UPWARD so an item can repeat
```

### Template: LCS
```java
int lcs(String a, String b) {
    int[][] dp = new int[a.length() + 1][b.length() + 1];
    for (int i = 1; i <= a.length(); i++)
        for (int j = 1; j <= b.length(); j++)
            dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1)
                ? dp[i - 1][j - 1] + 1
                : Math.max(dp[i - 1][j], dp[i][j - 1]);
    return dp[a.length()][b.length()];
}
```

### Pitfalls
- Wrong loop direction in knapsack (item reused).
- Using `Integer.MAX_VALUE` as infinity and then adding 1 (overflow). Use `amount + 1`.
- Counting ways: order of loops decides whether `1+2` and `2+1` are the same (coins outer = combinations, amount outer = permutations).
- Off-by-one with 1-based tables over 0-based strings.
- Memo with a mutable global that is not reset between test cases.

### What to say in the interview
"The state is ..., the transition is ..., base case ..., time is states times transitions, space can drop to ... by keeping only the previous row."

**Practice:** [LeetCode patterns, section 12](04-leetcode/patterns-tracker.md). Do them in the order listed.
