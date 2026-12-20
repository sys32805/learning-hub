# Solutions: stack and monotonic stack

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Sliding window](04-leetcode/solutions/03-sliding-window.md) | [Binary search](04-leetcode/solutions/05-binary-search.md) | [Theory: stack and queue](03-dsa-and-interview/algorithms/stack-queue.md)

Problems 20, 155 and 739 are answered on the [stack and queue theory page](03-dsa-and-interview/algorithms/stack-queue.md). This page answers the other three rows of the section. Code is LeetCode style (`class Solution`, `import java.util.*;` assumed) and was compiled and run on JDK 25.

**Pattern cue for the whole section:** "matching pairs", "undo order", or "next greater or smaller element". A monotonic stack keeps indices whose values only go one way. Each index is pushed once and popped once, so the whole scan is O(n).

### 150. Evaluate Reverse Polish Notation
**Cue:** operands come before their operator, so the last two numbers seen are the operands of the next operator. That is a stack.
**Brute force:** repeatedly search the token list for the first operator and rewrite it, O(n^2). **Optimal:** one pass, O(n) time, O(n) space.
```java
class Solution {
    public int evalRPN(String[] tokens) {
        Deque<Integer> st = new ArrayDeque<>();
        for (String t : tokens) {
            switch (t) {
                case "+" -> st.push(st.pop() + st.pop());
                case "*" -> st.push(st.pop() * st.pop());
                case "-" -> { int b = st.pop(), a = st.pop(); st.push(a - b); }
                case "/" -> { int b = st.pop(), a = st.pop(); st.push(a / b); }
                default -> st.push(Integer.parseInt(t));
            }
        }
        return st.pop();
    }
}
```
The arrow `switch` needs Java 14 or newer. For `-` and `/` the first pop is the right operand, so pop `b` first. Java integer division truncates toward zero, which is what the problem asks for.
**Dry run:** `["4","13","5","/","+"]`. Push 4, 13, 5. `/`: b=5, a=13, push 2. `+`: 2 + 4 = 6.
[LeetCode 150](https://leetcode.com/problems/evaluate-reverse-polish-notation/)

### 84. Largest Rectangle in Histogram
**Cue:** for each bar, "how far can it extend left and right before a shorter bar?" That is the nearest smaller element on each side, a monotonic stack.
**Brute force:** for every bar expand left and right, O(n^2). **Optimal:** one pass with a stack of increasing heights, O(n) time, O(n) space.
```java
class Solution {
    public int largestRectangleArea(int[] h) {
        Deque<Integer> st = new ArrayDeque<>();      // indices, heights increasing
        int best = 0, n = h.length;
        for (int i = 0; i <= n; i++) {
            int cur = i == n ? 0 : h[i];             // height 0 at the end flushes the stack
            while (!st.isEmpty() && h[st.peek()] >= cur) {
                int height = h[st.pop()];
                int left = st.isEmpty() ? -1 : st.peek();
                best = Math.max(best, height * (i - left - 1));
            }
            st.push(i);
        }
        return best;
    }
}
```
When a bar is popped, `i` is the first shorter bar on the right and the new stack top is the first shorter bar on the left, so the bar's rectangle spans `left + 1 .. i - 1`.
**Dry run:** `[2,1,5,6,2,3]`. At i=1 pop bar 2 (width 1, area 2). At i=4 pop 6 (area 6) then 5 (width 2, area 10). At the end pop 3 (area 3), 2 (width 4, area 8), 1 (width 6, area 6). Answer 10.
[LeetCode 84](https://leetcode.com/problems/largest-rectangle-in-histogram/)

### 853. Car Fleet
**Cue:** a car can never pass the car in front, so a car joins the fleet ahead if it would arrive no later than that car. Sort by position and compare arrival times.
**Brute force:** simulate time step by step, slow and imprecise. **Optimal:** sort, then one pass, O(n log n) time, O(n) space.
```java
class Solution {
    public int carFleet(int target, int[] position, int[] speed) {
        int n = position.length;
        Integer[] idx = new Integer[n];
        for (int i = 0; i < n; i++) idx[i] = i;
        Arrays.sort(idx, (a, b) -> position[b] - position[a]);   // closest to the target first
        int fleets = 0;
        double lead = 0;                                         // arrival time of the fleet ahead
        for (int i : idx) {
            double t = (double) (target - position[i]) / speed[i];
            if (t > lead) { fleets++; lead = t; }                // slower than the fleet ahead: a new fleet
        }
        return fleets;
    }
}
```
**Dry run:** `target=12, position=[10,8,0,5,3], speed=[2,4,1,1,3]`. Sorted by position the times are 1, 1, 7, 3, 12. Time 1 starts fleet 1. Time 1 is not greater than 1, so it joins. Time 7 starts fleet 2. Time 3 joins it. Time 12 starts fleet 3. Answer 3.
[LeetCode 853](https://leetcode.com/problems/car-fleet/)
