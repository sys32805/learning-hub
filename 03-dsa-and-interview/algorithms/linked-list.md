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

**Practice:** [LeetCode patterns, section 6](04-leetcode/patterns-tracker.md).
