# Solutions: linked list

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Binary search](04-leetcode/solutions/05-binary-search.md) | [Trees](04-leetcode/solutions/07-trees.md) | [Theory: linked list](03-dsa-and-interview/algorithms/linked-list.md)

Problems 206, 21 and 141/142 are answered on the [linked list theory page](03-dsa-and-interview/algorithms/linked-list.md). This page answers the other six rows. Code is LeetCode style and was compiled and run on JDK 25. `ListNode` is the LeetCode class (`int val; ListNode next;` with constructors `ListNode(int)` and `ListNode(int, ListNode)`).

**Pattern cue for the whole section:** pointer rewiring, cycles, "middle" or "nth from the end". Use a dummy head when the head can change, and fast and slow pointers (or two pointers n apart) to avoid a second pass.

### 143. Reorder List
**Cue:** the result alternates first, last, second, second last. That is the first half merged with the reversed second half.
**Brute force:** copy nodes to an array and relink by index, O(n) time, O(n) space. **Optimal:** find the middle, reverse the second half, weave, O(n) time, O(1) space.
```java
class Solution {
    public void reorderList(ListNode head) {
        if (head == null || head.next == null) return;
        ListNode slow = head, fast = head;
        while (fast.next != null && fast.next.next != null) { slow = slow.next; fast = fast.next.next; }
        ListNode prev = null, cur = slow.next;
        slow.next = null;                                   // cut the list in two
        while (cur != null) { ListNode nx = cur.next; cur.next = prev; prev = cur; cur = nx; }
        ListNode a = head, b = prev;
        while (b != null) {
            ListNode an = a.next, bn = b.next;
            a.next = b; b.next = an;
            a = an; b = bn;
        }
    }
}
```
**Dry run:** `1,2,3,4,5`. Middle is 3, second half `4,5` reverses to `5,4`. Weave: 1,5,2,4,3.
[LeetCode 143](https://leetcode.com/problems/reorder-list/)

### 19. Remove Nth Node From End of List
**Cue:** "nth from the end" in one pass. Move one pointer n steps ahead, then move both until the lead reaches the end.
**Brute force:** count the length, then walk to `length - n`, two passes. **Optimal:** one pass, O(n) time, O(1) space.
```java
class Solution {
    public ListNode removeNthFromEnd(ListNode head, int n) {
        ListNode dummy = new ListNode(0, head), fast = dummy, slow = dummy;
        for (int i = 0; i < n; i++) fast = fast.next;
        while (fast.next != null) { fast = fast.next; slow = slow.next; }
        slow.next = slow.next.next;                          // slow stops just before the target
        return dummy.next;
    }
}
```
**Dry run, removing the head:** `[1,2]`, n=2. `fast` moves to node 2, `fast.next` is null so `slow` stays on the dummy. `dummy.next = node 2`. The dummy node is what makes this case work without a special branch.
[LeetCode 19](https://leetcode.com/problems/remove-nth-node-from-end-of-list/)

### 2. Add Two Numbers
**Cue:** digits are stored in reverse order, so the head is the ones digit, exactly where schoolbook addition starts.
**Brute force:** convert to numbers, add, convert back. It overflows for long lists. **Optimal:** digit by digit with a carry, O(max(m, n)) time, O(1) extra space besides the output.
```java
class Solution {
    public ListNode addTwoNumbers(ListNode l1, ListNode l2) {
        ListNode dummy = new ListNode(0), tail = dummy;
        int carry = 0;
        while (l1 != null || l2 != null || carry != 0) {
            int sum = carry;
            if (l1 != null) { sum += l1.val; l1 = l1.next; }
            if (l2 != null) { sum += l2.val; l2 = l2.next; }
            tail.next = new ListNode(sum % 10);
            tail = tail.next;
            carry = sum / 10;
        }
        return dummy.next;
    }
}
```
**Dry run, carry at the end:** `[9,9,9] + [1]`. 9+1=10 writes 0 carry 1, then 9+1 gives 0 carry 1, then again 0 carry 1. Lists are done but `carry != 0`, so one more node 1 is added. Result `[0,0,0,1]`.
[LeetCode 2](https://leetcode.com/problems/add-two-numbers/)

### 138. Copy List with Random Pointer
**Cue:** a deep copy where nodes point to other nodes, so you need a map from each old node to its copy.
**Brute force:** for each random pointer, search the list for its index, O(n^2). **Optimal:** two passes with a hash map, O(n) time, O(n) space. (An O(1) space version interleaves copies into the list. It is harder to get right and the map version is the usual answer.)
```java
class Solution {
    static class Node { int val; Node next, random; Node(int v) { val = v; } }   // LeetCode supplies this

    public Node copyRandomList(Node head) {
        if (head == null) return null;
        Map<Node, Node> copy = new HashMap<>();
        for (Node p = head; p != null; p = p.next) copy.put(p, new Node(p.val));   // pass 1: create copies
        for (Node p = head; p != null; p = p.next) {                                // pass 2: wire next and random
            copy.get(p).next = copy.get(p.next);
            copy.get(p).random = copy.get(p.random);
        }
        return copy.get(head);
    }
}
```
**Dry run, null and self pointers:** `HashMap.get(null)` returns null, so a missing `next` or `random` stays null with no special case. A node whose `random` is itself maps to its own copy.
[LeetCode 138](https://leetcode.com/problems/copy-list-with-random-pointer/)

### 146. LRU Cache
**Cue:** O(1) lookup plus O(1) "move to most recent" and "evict least recent". A hash map for lookup and a doubly linked list for order.
**Brute force:** a list with a scan on every call, O(n). **Optimal:** map plus doubly linked list, O(1) per operation, O(capacity) space.
```java
class LRUCache {
    private static class Node { int key, val; Node prev, next; Node(int k, int v) { key = k; val = v; } }
    private final int cap;
    private final Map<Integer, Node> map = new HashMap<>();
    private final Node head = new Node(0, 0), tail = new Node(0, 0);   // sentinels: head.next is newest, tail.prev is oldest

    public LRUCache(int capacity) { cap = capacity; head.next = tail; tail.prev = head; }

    public int get(int key) {
        Node n = map.get(key);
        if (n == null) return -1;
        unlink(n); addFront(n);
        return n.val;
    }

    public void put(int key, int value) {
        Node n = map.get(key);
        if (n != null) { n.val = value; unlink(n); addFront(n); return; }
        if (map.size() == cap) { Node lru = tail.prev; unlink(lru); map.remove(lru.key); }
        n = new Node(key, value);
        map.put(key, n); addFront(n);
    }

    private void unlink(Node n) { n.prev.next = n.next; n.next.prev = n.prev; }
    private void addFront(Node n) { n.next = head.next; n.prev = head; head.next.prev = n; head.next = n; }
}
```
The node stores its key so eviction can remove the map entry. In an interview you can also say `LinkedHashMap` with `accessOrder=true` and an overridden `removeEldestEntry` does this in a few lines, then write the manual version if asked.
**Dry run:** capacity 2. `put(1,1)`, `put(2,2)`, `get(1)` returns 1 and makes 1 newest. `put(3,3)` evicts 2. `get(2)` returns -1.
[LeetCode 146](https://leetcode.com/problems/lru-cache/)

### 23. Merge k Sorted Lists
**Cue:** "merge k sorted" means a min-heap holding the current head of each list.
**Brute force:** collect all values, sort, rebuild, O(N log N). **Optimal:** heap of at most k nodes, O(N log k) time, O(k) space, where N is the total node count.
```java
class Solution {
    public ListNode mergeKLists(ListNode[] lists) {
        PriorityQueue<ListNode> pq = new PriorityQueue<>((a, b) -> Integer.compare(a.val, b.val));
        for (ListNode l : lists) if (l != null) pq.add(l);
        ListNode dummy = new ListNode(0), tail = dummy;
        while (!pq.isEmpty()) {
            ListNode n = pq.poll();
            tail.next = n; tail = n;
            if (n.next != null) pq.add(n.next);
        }
        return dummy.next;
    }
}
```
**Dry run, empty input:** `lists = []` or all lists null leaves the heap empty, so the loop never runs and `dummy.next` is null.
[LeetCode 23](https://leetcode.com/problems/merge-k-sorted-lists/)
