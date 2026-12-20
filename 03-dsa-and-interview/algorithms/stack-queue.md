# Stack & Queue (interview)

**Goal:** monotonic stack, parentheses, histogram, BFS queue, sliding window max ideas.

**Package:** [com.interview.stackqueue](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/stackqueue)

## Patterns

```java
Deque<Integer> st = new ArrayDeque<>();
// monotonic decreasing stack example
for (int x : nums) {
  while (!st.isEmpty() && st.peek() < x) st.pop();
  st.push(x);
}
```

## Start with these files

| File | GitHub |
|------|--------|
| `MaximumHistogram.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/stackqueue/MaximumHistogram.java) |
| `RemoveExtraBrackets.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/stackqueue/RemoveExtraBrackets.java) |
| `ReverseStackUsingRecursion.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/stackqueue/ReverseStackUsingRecursion.java) |
| `CircularQueue.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/stackqueue/CircularQueue.java) |
| `MedianFinder.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/stackqueue/MedianFinder.java) |

## Next

[binary-search.md](03-dsa-and-interview/algorithms/binary-search.md)

---

## Deep dive: stack, queue, deque, monotonic structures

### Use `ArrayDeque`
```java
Deque<Integer> stack = new ArrayDeque<>();   // push, pop, peek at the head
Queue<Integer> queue = new ArrayDeque<>();   // offer, poll, peek
Deque<Integer> dq    = new ArrayDeque<>();   // addFirst, addLast, pollFirst, pollLast
```
Avoid `Stack` (legacy, synchronised) and `LinkedList` (more memory). `ArrayDeque` rejects `null`.

### Patterns
| Clue | Pattern |
|------|---------|
| Matching brackets, nested structure, undo | Stack |
| Next greater / smaller element, histogram, temperatures | Monotonic stack |
| Sliding window maximum | Monotonic deque (indexes, decreasing values) |
| BFS, level order, scheduling | Queue |
| Implement a queue with stacks (and reverse) | Two stacks, amortised O(1) |
| Min stack | Stack of pairs or a parallel min stack |
| Evaluate expressions | Operand stack + operator stack (shunting-yard) |

### Sliding window maximum
```java
int[] maxSlidingWindow(int[] nums, int k) {
    int n = nums.length;
    int[] res = new int[n - k + 1];
    Deque<Integer> dq = new ArrayDeque<>();            // indexes, values decreasing from front to back
    for (int i = 0; i < n; i++) {
        while (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();          // out of window
        while (!dq.isEmpty() && nums[dq.peekLast()] < nums[i]) dq.pollLast();     // smaller values can never win
        dq.addLast(i);
        if (i >= k - 1) res[i - k + 1] = nums[dq.peekFirst()];
    }
    return res;
}
```

### Valid parentheses
```java
boolean isValid(String s) {
    Deque<Character> st = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        if (c == '(') st.push(')');
        else if (c == '[') st.push(']');
        else if (c == '{') st.push('}');
        else if (st.isEmpty() || st.pop() != c) return false;
    }
    return st.isEmpty();
}
```

### Largest rectangle in histogram
```java
int largestRectangle(int[] h) {
    Deque<Integer> st = new ArrayDeque<>();            // indexes with increasing heights
    int best = 0;
    for (int i = 0; i <= h.length; i++) {
        int cur = (i == h.length) ? 0 : h[i];
        while (!st.isEmpty() && cur < h[st.peek()]) {
            int height = h[st.pop()];
            int left = st.isEmpty() ? -1 : st.peek();
            best = Math.max(best, height * (i - left - 1));
        }
        st.push(i);
    }
    return best;
}
```

### Why monotonic stacks are O(n)
Each index is pushed once and popped once, so the inner `while` costs O(n) in total, not per element.

### Implementation questions
- Bounded blocking queue (producer-consumer): [Concurrency](03-dsa-and-interview/concepts/concurrency-deep-dive.md).
- Circular buffer: array + head + count, modulo arithmetic.
- Stack with `getMin` in O(1): keep `(value, minSoFar)`.

## Practice: cover the answer, then check
Try each problem on paper first. Say the approach and the complexity out loud, then open the answer. Code is LeetCode style and was compiled and run on JDK 25. It uses `ArrayDeque` as the stack, because the legacy `Stack` class is synchronized and slower.

#### 20. Valid Parentheses
Given a string of `()[]{}`, is it balanced? What are the answers for `"([]{})"`, `"(]"`, `"("` and `"]"`? ([LeetCode 20](https://leetcode.com/problems/valid-parentheses/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Push the closing bracket you expect for each opener. For a closer, the stack must be non-empty and its top must equal it. At the end the stack must be empty. O(n) time, O(n) space. Answers: true, false, false (unclosed opener left on the stack), false (closer with an empty stack).

```java
class Solution {
    public boolean isValid(String s) {
        Deque<Character> st = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(') st.push(')');
            else if (c == '[') st.push(']');
            else if (c == '{') st.push('}');
            else if (st.isEmpty() || st.pop() != c) return false;
        }
        return st.isEmpty();
    }
}
```
</details>

#### 155. Min Stack
Design a stack with `push`, `pop`, `top` and `getMin`, all in O(1). ([LeetCode 155](https://leetcode.com/problems/min-stack/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Store the minimum so far next to each value. The minimum after a pop is then already known: it is the pair now on top. O(1) per operation, O(n) space.

```java
class MinStack {
    private final Deque<int[]> st = new ArrayDeque<>();    // each entry: {value, min of the stack up to here}

    public void push(int val) {
        int min = st.isEmpty() ? val : Math.min(val, st.peek()[1]);
        st.push(new int[] { val, min });
    }
    public void pop() { st.pop(); }
    public int top() { return st.peek()[0]; }
    public int getMin() { return st.peek()[1]; }
}
```
</details>

#### 739. Daily Temperatures
For each day, how many days until a warmer temperature (0 if none)? What is the answer for `[73,74,75,71,69,72,76,73]`? ([LeetCode 739](https://leetcode.com/problems/daily-temperatures/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Monotonic stack of indices whose temperatures are decreasing. When a warmer day arrives, pop every colder day and fill in its wait. Each index is pushed and popped once: O(n) time, O(n) space. Answer: `[1,1,4,2,1,1,0,0]`. Days left on the stack at the end keep the default 0.

```java
class Solution {
    public int[] dailyTemperatures(int[] t) {
        int[] res = new int[t.length];
        Deque<Integer> st = new ArrayDeque<>();            // indices, temperatures decreasing
        for (int i = 0; i < t.length; i++) {
            while (!st.isEmpty() && t[st.peek()] < t[i]) {
                int j = st.pop();
                res[j] = i - j;
            }
            st.push(i);
        }
        return res;
    }
}
```
</details>

**Practice:** [LeetCode patterns, section 4](04-leetcode/patterns-tracker.md).
