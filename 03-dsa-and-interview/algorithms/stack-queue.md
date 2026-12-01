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

**Practice:** [LeetCode patterns, section 4](04-leetcode/patterns-tracker.md).
