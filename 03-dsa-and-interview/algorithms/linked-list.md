# Linked list (interview)

**Goal:** reverse, middle, cycle, merge, dummy head, fast/slow pointers.

**Package:** [com.interview.linklist](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/linklist)

## Patterns

```java
// Reverse iterative
ListNode prev = null, cur = head;
while (cur != null) {
  ListNode next = cur.next;
  cur.next = prev;
  prev = cur;
  cur = next;
}
return prev;

// Fast / slow — middle or cycle
ListNode slow = head, fast = head;
while (fast != null && fast.next != null) {
  slow = slow.next;
  fast = fast.next.next;
}
```

## Start with these files

| File | GitHub |
|------|--------|
| `DeleteDuplicateNodes.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/linklist/DeleteDuplicateNodes.java) |
| `AddNumberRepresentedByLinkList.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/linklist/AddNumberRepresentedByLinkList.java) |
| `FlattenLinkList.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/linklist/FlattenLinkList.java) |
| `CopyLinkListWIthArbitPointer.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/linklist/CopyLinkListWIthArbitPointer.java) |
| `Merge sorted style` | browse [folder](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/linklist) |

## Related

- Concepts SSL/DLL: [data-structures.md](03-dsa-and-interview/concepts/data-structures.md)  
- Next: [stack-queue.md](03-dsa-and-interview/algorithms/stack-queue.md)

---

## Deep dive: linked list toolkit

Three tricks solve most problems: **dummy head**, **fast and slow pointers**, **reverse in place**.

```java
// reverse
ListNode reverse(ListNode head) {
    ListNode prev = null;
    while (head != null) {
        ListNode next = head.next;
        head.next = prev;
        prev = head;
        head = next;
    }
    return prev;
}

// middle (for even length returns the second middle)
ListNode middle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
    return slow;
}

// cycle start (Floyd)
ListNode detectCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next; fast = fast.next.next;
        if (slow == fast) {
            ListNode p = head;
            while (p != slow) { p = p.next; slow = slow.next; }
            return p;                                   // entry of the cycle
        }
    }
    return null;
}

// merge two sorted lists using a dummy head
ListNode merge(ListNode a, ListNode b) {
    ListNode dummy = new ListNode(0), tail = dummy;
    while (a != null && b != null) {
        if (a.val <= b.val) { tail.next = a; a = a.next; } else { tail.next = b; b = b.next; }
        tail = tail.next;
    }
    tail.next = (a != null) ? a : b;
    return dummy.next;
}

// remove n-th from end: gap of n between two pointers
ListNode removeNthFromEnd(ListNode head, int n) {
    ListNode dummy = new ListNode(0, head), fast = dummy, slow = dummy;
    for (int i = 0; i < n; i++) fast = fast.next;
    while (fast.next != null) { fast = fast.next; slow = slow.next; }
    slow.next = slow.next.next;
    return dummy.next;
}
```

| Problem | Combination |
|---------|-------------|
| Palindrome list | Find middle, reverse second half, compare |
| Reorder list | Middle, reverse second half, interleave |
| Sort list in O(n log n), O(1) extra | Merge sort: split at middle, sort halves, merge |
| Intersection of two lists | Two pointers switching heads at the end |
| Merge k sorted lists | Min-heap of heads O(N log k) |
| Copy list with random pointer | Map old to new, or interleave copies |
| LRU cache | Doubly linked list + map ([LRU](09-lld/lru-cache.md)) |

Pitfalls: null head, single node, losing the `next` pointer before reassigning it, and forgetting `tail.next = null` in partition problems (creates a cycle). Draw boxes and arrows before coding.

## Practice: cover the answer, then check
Try each problem on paper first (draw boxes and arrows). Say the approach and the complexity out loud, then open the answer. LeetCode supplies `class ListNode { int val; ListNode next; ListNode(int val) { this.val = val; } }`. Code was compiled and run on JDK 25.

#### 206. Reverse Linked List
Reverse a singly linked list. What is the result for `1 -> 2 -> 3`? ([LeetCode 206](https://leetcode.com/problems/reverse-linked-list/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Walk the list and point each node at the previous one. Save `next` before overwriting it, or you lose the rest of the list. O(n) time, O(1) space. Result `3 -> 2 -> 1`. An empty list or a single node is returned unchanged.

```java
class Solution {
    public ListNode reverseList(ListNode head) {
        ListNode prev = null;
        while (head != null) {
            ListNode next = head.next;                     // save before overwriting
            head.next = prev;
            prev = head;
            head = next;
        }
        return prev;
    }
}
```
</details>

#### 21. Merge Two Sorted Lists
Merge two sorted lists into one sorted list. What is the result for `1 -> 2 -> 4` and `1 -> 3 -> 4`? ([LeetCode 21](https://leetcode.com/problems/merge-two-sorted-lists/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Use a dummy head so the first node needs no special case. Attach the smaller front node each time, then attach whatever list is left. O(n + m) time, O(1) space (nodes are reused). Result `1 -> 1 -> 2 -> 3 -> 4 -> 4`. If one list is empty, the other is returned.

```java
class Solution {
    public ListNode mergeTwoLists(ListNode a, ListNode b) {
        ListNode dummy = new ListNode(0), tail = dummy;
        while (a != null && b != null) {
            if (a.val <= b.val) { tail.next = a; a = a.next; }
            else { tail.next = b; b = b.next; }
            tail = tail.next;
        }
        tail.next = (a != null) ? a : b;
        return dummy.next;
    }
}
```
</details>

#### 141. Linked List Cycle
Return true if the list has a cycle, using O(1) extra space. ([LeetCode 141](https://leetcode.com/problems/linked-list-cycle/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Floyd's tortoise and hare. `slow` moves one step, `fast` two. In a cycle `fast` gains one node per step on `slow`, so they must meet. Without a cycle `fast` reaches `null`. O(n) time, O(1) space. A `HashSet` of visited nodes also works but uses O(n) space. Check `fast != null && fast.next != null` in that order to avoid a `NullPointerException`.

```java
class Solution {
    public boolean hasCycle(ListNode head) {
        ListNode slow = head, fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
            if (slow == fast) return true;
        }
        return false;
    }
}
```
</details>

**Practice:** [LeetCode patterns, section 6](04-leetcode/patterns-tracker.md).
