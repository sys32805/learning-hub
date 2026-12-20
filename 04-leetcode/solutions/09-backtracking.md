# Solutions: backtracking

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Heap](04-leetcode/solutions/08-heap.md) | [Tries](04-leetcode/solutions/10-tries.md) | [Theory: advanced patterns](03-dsa-and-interview/algorithms/advanced-patterns.md)

Problem 78 (Subsets) is answered on the [advanced patterns page](03-dsa-and-interview/algorithms/advanced-patterns.md). This page answers the rest of the section. Code is LeetCode style and was compiled and run on JDK 25.

**Pattern cue for the whole section:** "all combinations, permutations, subsets, or placements". Template: choose, recurse, undo.
```text
dfs(state):
    if state is complete: record a copy of it; return
    for each choice: if allowed -> apply it, dfs(next), undo it
```
Always record a **copy** of the path (`new ArrayList<>(path)`), because the same list is changed afterwards. To skip duplicates, sort first and skip a value equal to the previous one at the same depth.

### 90. Subsets II
**Cue:** subsets of an array with duplicates, with no duplicate subsets in the result.
**Brute force:** build all subsets and remove duplicates with a set. **Optimal:** sort, and skip a repeated value at the same level. O(n * 2^n) time, O(n) extra space.
```java
class Solution {
    public List<List<Integer>> subsetsWithDup(int[] nums) {
        Arrays.sort(nums);
        List<List<Integer>> out = new ArrayList<>();
        dfs(nums, 0, new ArrayList<>(), out);
        return out;
    }
    private void dfs(int[] nums, int start, List<Integer> path, List<List<Integer>> out) {
        out.add(new ArrayList<>(path));
        for (int i = start; i < nums.length; i++) {
            if (i > start && nums[i] == nums[i - 1]) continue;   // same value already tried at this level
            path.add(nums[i]);
            dfs(nums, i + 1, path, out);
            path.remove(path.size() - 1);
        }
    }
}
```
**Dry run:** `[1,2,2]`. Result `[], [1], [1,2], [1,2,2], [2], [2,2]`. At the top level the second `2` is skipped because `i > start` and it equals the first. Inside `[1,2]` the second `2` is allowed because `i == start`.
[LeetCode 90](https://leetcode.com/problems/subsets-ii/)

### 46. Permutations
**Cue:** order matters and every element is used once. Use a `used` flag per index.
**Brute force and optimal:** n! results, O(n * n!) time, O(n) extra space.
```java
class Solution {
    public List<List<Integer>> permute(int[] nums) {
        List<List<Integer>> out = new ArrayList<>();
        dfs(nums, new boolean[nums.length], new ArrayList<>(), out);
        return out;
    }
    private void dfs(int[] nums, boolean[] used, List<Integer> path, List<List<Integer>> out) {
        if (path.size() == nums.length) { out.add(new ArrayList<>(path)); return; }
        for (int i = 0; i < nums.length; i++) {
            if (used[i]) continue;
            used[i] = true; path.add(nums[i]);
            dfs(nums, used, path, out);
            path.remove(path.size() - 1); used[i] = false;
        }
    }
}
```
**Dry run:** `[1,2,3]` gives 6 permutations starting `[1,2,3], [1,3,2], [2,1,3]`. Edge: `[1]` gives `[[1]]`.
[LeetCode 46](https://leetcode.com/problems/permutations/)

### 47. Permutations II
**Cue:** permutations of an array with duplicates, with no duplicate results.
**Optimal:** sort, and skip a value equal to the previous one when the previous copy is not currently in use.
```java
class Solution {
    public List<List<Integer>> permuteUnique(int[] nums) {
        Arrays.sort(nums);
        List<List<Integer>> out = new ArrayList<>();
        dfs(nums, new boolean[nums.length], new ArrayList<>(), out);
        return out;
    }
    private void dfs(int[] nums, boolean[] used, List<Integer> path, List<List<Integer>> out) {
        if (path.size() == nums.length) { out.add(new ArrayList<>(path)); return; }
        for (int i = 0; i < nums.length; i++) {
            if (used[i]) continue;
            if (i > 0 && nums[i] == nums[i - 1] && !used[i - 1]) continue;   // force equal values to be used left to right
            used[i] = true; path.add(nums[i]);
            dfs(nums, used, path, out);
            path.remove(path.size() - 1); used[i] = false;
        }
    }
}
```
**Dry run:** `[1,1,2]` gives `[1,1,2], [1,2,1], [2,1,1]`. When the first `1` is not in use, the second `1` is skipped, so the two equal values are always placed in index order.
[LeetCode 47](https://leetcode.com/problems/permutations-ii/)

### 39. Combination Sum
**Cue:** pick numbers that add up to a target, and a number can be reused. Recurse with the same start index to allow reuse, and never look backwards to avoid reordered duplicates.
**Optimal:** sort so you can stop early. Time is exponential in target / min(candidates).
```java
class Solution {
    public List<List<Integer>> combinationSum(int[] candidates, int target) {
        Arrays.sort(candidates);
        List<List<Integer>> out = new ArrayList<>();
        dfs(candidates, 0, target, new ArrayList<>(), out);
        return out;
    }
    private void dfs(int[] c, int start, int left, List<Integer> path, List<List<Integer>> out) {
        if (left == 0) { out.add(new ArrayList<>(path)); return; }
        for (int i = start; i < c.length; i++) {
            if (c[i] > left) break;                  // sorted, so every later value is too big as well
            path.add(c[i]);
            dfs(c, i, left - c[i], path, out);       // i, not i + 1: the same number may be reused
            path.remove(path.size() - 1);
        }
    }
}
```
**Dry run:** `[2,3,6,7]`, target 7. `2,2,3` sums to 7, then `7` alone. Result `[[2,2,3],[7]]`.
[LeetCode 39](https://leetcode.com/problems/combination-sum/)

### 40. Combination Sum II
**Cue:** each number may be used once, and the input has duplicates. Sort, recurse with `i + 1`, and skip a value equal to the previous at the same level.
```java
class Solution {
    public List<List<Integer>> combinationSum2(int[] candidates, int target) {
        Arrays.sort(candidates);
        List<List<Integer>> out = new ArrayList<>();
        dfs(candidates, 0, target, new ArrayList<>(), out);
        return out;
    }
    private void dfs(int[] c, int start, int left, List<Integer> path, List<List<Integer>> out) {
        if (left == 0) { out.add(new ArrayList<>(path)); return; }
        for (int i = start; i < c.length; i++) {
            if (c[i] > left) break;
            if (i > start && c[i] == c[i - 1]) continue;
            path.add(c[i]);
            dfs(c, i + 1, left - c[i], path, out);
            path.remove(path.size() - 1);
        }
    }
}
```
**Complexity:** O(2^n) time worst case, O(n) extra space.
**Dry run:** `[10,1,2,7,6,1,5]`, target 8, sorted `[1,1,2,5,6,7,10]`. Result `[1,1,6], [1,2,5], [1,7], [2,6]`. A second `1` is only used directly after the first one is on the path.
[LeetCode 40](https://leetcode.com/problems/combination-sum-ii/)

### 17. Letter Combinations of a Phone Number
**Cue:** one choice per digit, each from a fixed set of letters.
**Optimal:** O(4^n * n) time, one string per result.
```java
class Solution {
    private static final String[] KEYS = {"", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"};
    public List<String> letterCombinations(String digits) {
        List<String> out = new ArrayList<>();
        if (digits.isEmpty()) return out;                 // not [""]
        dfs(digits, 0, new StringBuilder(), out);
        return out;
    }
    private void dfs(String d, int i, StringBuilder sb, List<String> out) {
        if (i == d.length()) { out.add(sb.toString()); return; }
        for (char c : KEYS[d.charAt(i) - '0'].toCharArray()) {
            sb.append(c);
            dfs(d, i + 1, sb, out);
            sb.setLength(sb.length() - 1);
        }
    }
}
```
**Dry run:** `"23"` gives `ad, ae, af, bd, be, bf, cd, ce, cf`. Edge: `""` returns an empty list.
[LeetCode 17](https://leetcode.com/problems/letter-combinations-of-a-phone-number/)

### 22. Generate Parentheses
**Cue:** build the string left to right, adding `(` while fewer than n are open and `)` only while there are more opens than closes. Invalid prefixes are never built.
**Optimal:** the number of results is the nth Catalan number, so time is about O(4^n / sqrt(n)).
```java
class Solution {
    public List<String> generateParenthesis(int n) {
        List<String> out = new ArrayList<>();
        dfs(n, 0, 0, new StringBuilder(), out);
        return out;
    }
    private void dfs(int n, int open, int close, StringBuilder sb, List<String> out) {
        if (sb.length() == 2 * n) { out.add(sb.toString()); return; }
        if (open < n) { sb.append('('); dfs(n, open + 1, close, sb, out); sb.setLength(sb.length() - 1); }
        if (close < open) { sb.append(')'); dfs(n, open, close + 1, sb, out); sb.setLength(sb.length() - 1); }
    }
}
```
**Dry run:** `n=3` gives 5 strings: `((())), (()()), (())(), ()(()), ()()()`. `n=1` gives `["()"]`.
[LeetCode 22](https://leetcode.com/problems/generate-parentheses/)

### 79. Word Search
**Cue:** a path through a grid where each cell is used once. DFS from each start cell, marking the cell while it is on the path and restoring it after.
**Optimal:** O(m n 3^L) time (L is the word length), O(L) recursion space.
```java
class Solution {
    public boolean exist(char[][] board, String word) {
        for (int r = 0; r < board.length; r++)
            for (int c = 0; c < board[0].length; c++)
                if (dfs(board, word, 0, r, c)) return true;
        return false;
    }
    private boolean dfs(char[][] b, String w, int i, int r, int c) {
        if (i == w.length()) return true;
        if (r < 0 || c < 0 || r >= b.length || c >= b[0].length || b[r][c] != w.charAt(i)) return false;
        char saved = b[r][c];
        b[r][c] = '#';                                    // mark as used on this path
        boolean found = dfs(b, w, i + 1, r + 1, c) || dfs(b, w, i + 1, r - 1, c)
                || dfs(b, w, i + 1, r, c + 1) || dfs(b, w, i + 1, r, c - 1);
        b[r][c] = saved;                                  // undo
        return found;
    }
}
```
**Dry run:** board `[[A,B,C,E],[S,F,C,S],[A,D,E,E]]`. `"ABCCED"` is true. `"ABCB"` is false, because the second `B` would reuse the first one, which is marked `#`.
[LeetCode 79](https://leetcode.com/problems/word-search/)

### 131. Palindrome Partitioning
**Cue:** cut a string into pieces where every piece is a palindrome. At each position, try every end that makes a palindrome, then continue after it.
**Optimal:** O(n * 2^n) time, O(n) space. Precomputing a palindrome table removes the repeated checks.
```java
class Solution {
    public List<List<String>> partition(String s) {
        List<List<String>> out = new ArrayList<>();
        dfs(s, 0, new ArrayList<>(), out);
        return out;
    }
    private void dfs(String s, int start, List<String> path, List<List<String>> out) {
        if (start == s.length()) { out.add(new ArrayList<>(path)); return; }
        for (int end = start; end < s.length(); end++) {
            if (!isPal(s, start, end)) continue;
            path.add(s.substring(start, end + 1));
            dfs(s, end + 1, path, out);
            path.remove(path.size() - 1);
        }
    }
    private boolean isPal(String s, int i, int j) {
        while (i < j) if (s.charAt(i++) != s.charAt(j--)) return false;
        return true;
    }
}
```
**Dry run:** `"aab"` gives `[[a,a,b],[aa,b]]`. `"ab"` is not a palindrome, so only `[a,b]` remains for it.
[LeetCode 131](https://leetcode.com/problems/palindrome-partitioning/)

### 51. N-Queens
**Cue:** place one queen per row. A column or a diagonal that is already used is skipped. Cells on the same `\` diagonal share `row - col`, and cells on the same `/` diagonal share `row + col`.
**Optimal:** O(n!) in the worst case, with O(1) conflict checks from three boolean arrays and O(n) space.
```java
class Solution {
    public List<List<String>> solveNQueens(int n) {
        List<List<String>> out = new ArrayList<>();
        dfs(n, 0, new int[n], new boolean[n], new boolean[2 * n], new boolean[2 * n], out);
        return out;
    }
    private void dfs(int n, int r, int[] colOf, boolean[] cols, boolean[] d1, boolean[] d2, List<List<String>> out) {
        if (r == n) {
            List<String> board = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                char[] row = new char[n];
                Arrays.fill(row, '.');
                row[colOf[i]] = 'Q';
                board.add(new String(row));
            }
            out.add(board);
            return;
        }
        for (int c = 0; c < n; c++) {
            if (cols[c] || d1[r + c] || d2[r - c + n]) continue;   // + n keeps the index above zero
            cols[c] = d1[r + c] = d2[r - c + n] = true;
            colOf[r] = c;
            dfs(n, r + 1, colOf, cols, d1, d2, out);
            cols[c] = d1[r + c] = d2[r - c + n] = false;
        }
    }
}
```
**Dry run:** `n=4` has exactly 2 solutions, for example `[".Q..","...Q","Q...","..Q."]`. `n=1` gives `[["Q"]]`. `n=2` and `n=3` have none, and the search returns an empty list.
[LeetCode 51](https://leetcode.com/problems/n-queens/)
