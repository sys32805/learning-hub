# Trees (interview)

**Goal:** DFS/BFS traversals, BST ops, LCA, path sums, serialize ideas, balanced trees awareness.

**Package:** [com.interview.tree](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/tree) (78 files)

## Patterns

```java
// DFS
void dfs(TreeNode n) {
  if (n == null) return;
  dfs(n.left);
  dfs(n.right);
}

// BFS
Queue<TreeNode> q = new ArrayDeque<>();
q.add(root);
while (!q.isEmpty()) {
  TreeNode cur = q.poll();
  if (cur.left != null) q.add(cur.left);
  if (cur.right != null) q.add(cur.right);
}
```

## Start with these files

| File | GitHub |
|------|--------|
| `BinaryTree.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/tree/BinaryTree.java) |
| `BinaryTreeMaximumPathSum.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/tree/BinaryTreeMaximumPathSum.java) |
| `BinaryTreeToDoubleLinkList.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/tree/BinaryTreeToDoubleLinkList.java) |
| `AVLTree.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/tree/AVLTree.java) |
| `AddGreaterValueNodeToEveryNode.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/tree/AddGreaterValueNodeToEveryNode.java) |

## Next

[graphs.md](03-dsa-and-interview/algorithms/graphs.md)

---

## Deep dive: what to recognise and the templates

### Recognition
| Clue | Technique |
|------|-----------|
| "Depth", "height", "balanced", "diameter" | Post-order DFS returning a value (height) |
| "Level by level", "right side view", "zigzag" | BFS with level size loop |
| "Sorted", "kth smallest", "validate" | In-order traversal of a BST |
| "Path sum", "max path" | DFS carrying a running value, global max for best path through a node |
| "Lowest common ancestor" | Recursive search: return node if found on both sides |
| "Build tree from traversals" | Index map for in-order, recurse on ranges |

### Traversals, iterative (interviewers ask for these)
```java
// in-order with a stack
List<Integer> inorder(TreeNode root) {
    List<Integer> out = new ArrayList<>();
    Deque<TreeNode> st = new ArrayDeque<>();
    TreeNode cur = root;
    while (cur != null || !st.isEmpty()) {
        while (cur != null) { st.push(cur); cur = cur.left; }
        cur = st.pop();
        out.add(cur.val);
        cur = cur.right;
    }
    return out;
}

// level order
List<List<Integer>> levels(TreeNode root) {
    List<List<Integer>> res = new ArrayList<>();
    if (root == null) return res;
    Queue<TreeNode> q = new ArrayDeque<>();
    q.add(root);
    while (!q.isEmpty()) {
        int size = q.size();                       // snapshot: nodes on this level
        List<Integer> level = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            TreeNode n = q.poll();
            level.add(n.val);
            if (n.left != null) q.add(n.left);
            if (n.right != null) q.add(n.right);
        }
        res.add(level);
    }
    return res;
}
```

### Return a value and update a global (diameter, max path sum)
```java
int best = Integer.MIN_VALUE;
int maxPathSum(TreeNode root) { gain(root); return best; }
int gain(TreeNode n) {
    if (n == null) return 0;
    int l = Math.max(0, gain(n.left));            // ignore negative branches
    int r = Math.max(0, gain(n.right));
    best = Math.max(best, n.val + l + r);          // path that bends at this node
    return n.val + Math.max(l, r);                 // path that continues upward: one side only
}
```

### Validate BST (common bug: comparing only to the parent)
```java
boolean isValid(TreeNode n, long lo, long hi) {
    if (n == null) return true;
    if (n.val <= lo || n.val >= hi) return false;
    return isValid(n.left, lo, n.val) && isValid(n.right, n.val, hi);
}
// call: isValid(root, Long.MIN_VALUE, Long.MAX_VALUE)
```

### Lowest common ancestor (binary tree)
```java
TreeNode lca(TreeNode root, TreeNode p, TreeNode q) {
    if (root == null || root == p || root == q) return root;
    TreeNode l = lca(root.left, p, q), r = lca(root.right, p, q);
    return (l != null && r != null) ? root : (l != null ? l : r);
}
```

### Complexity and pitfalls
- DFS and BFS are O(n) time. Recursion space is O(h): O(log n) balanced, O(n) skewed. A skewed tree with 100,000 nodes can overflow the stack, so mention an iterative version.
- BFS space is O(w), the widest level.
- BST operations are O(h). Balanced BSTs (AVL, red-black) keep h at log n. `TreeMap` is a red-black tree.
- Edge cases: null root, single node, skewed tree, duplicate values, negative values, `Integer.MIN_VALUE` as a node value (use `long` bounds).

### Related ideas worth knowing
- Trie, segment tree and Fenwick tree for prefix and range queries. Heap is a complete binary tree stored in an array.
- Serialize and deserialize: pre-order with null markers, or level order.
- Morris traversal does in-order in O(1) space (rarely required).

## Practice: cover the answer, then check
Try each problem on paper first. Say what each recursive call returns before you code. Then open the answer. LeetCode supplies `class TreeNode { int val; TreeNode left, right; TreeNode(int val) { this.val = val; } }`. Code was compiled and run on JDK 25.

#### 104. Maximum Depth of Binary Tree
Return the number of nodes on the longest root-to-leaf path. What is the answer for the tree `3 / (9, 20 / (15, 7))`? ([LeetCode 104](https://leetcode.com/problems/maximum-depth-of-binary-tree/))

<details>
<summary>Show answer: approach, code, complexity</summary>

The depth of a node is 1 plus the larger depth of its children, and a null node has depth 0. O(n) time, O(h) stack space where h is the tree height (O(n) for a degenerate tree). Answer: 3. For a very deep (skewed) tree, use BFS by levels instead, to avoid `StackOverflowError`.

```java
class Solution {
    public int maxDepth(TreeNode root) {
        if (root == null) return 0;
        return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
    }
}
```
</details>

#### 226. Invert Binary Tree
Mirror the tree: swap the left and right child of every node. ([LeetCode 226](https://leetcode.com/problems/invert-binary-tree/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Invert both subtrees, then swap the two pointers. O(n) time, O(h) space. A `null` root returns `null`. The order does not matter (swap first or recurse first), as long as you do not recurse on the old pointers after overwriting them.

```java
class Solution {
    public TreeNode invertTree(TreeNode root) {
        if (root == null) return null;
        TreeNode left = invertTree(root.left);
        TreeNode right = invertTree(root.right);
        root.left = right;
        root.right = left;
        return root;
    }
}
```
</details>

#### 102. Binary Tree Level Order Traversal
Return the values level by level, as a list of lists. What is the answer for the tree in problem 104? ([LeetCode 102](https://leetcode.com/problems/binary-tree-level-order-traversal/))

<details>
<summary>Show answer: approach, code, complexity</summary>

BFS with a queue. Before processing a level, read `q.size()`: that is exactly the number of nodes on this level. O(n) time, O(w) space where w is the widest level. Answer: `[[3],[9,20],[15,7]]`. An empty tree returns an empty list, not a list with an empty list.

```java
class Solution {
    public List<List<Integer>> levelOrder(TreeNode root) {
        List<List<Integer>> res = new ArrayList<>();
        if (root == null) return res;
        Queue<TreeNode> q = new ArrayDeque<>();
        q.add(root);
        while (!q.isEmpty()) {
            int size = q.size();                           // nodes on the current level
            List<Integer> level = new ArrayList<>();
            for (int i = 0; i < size; i++) {
                TreeNode n = q.poll();
                level.add(n.val);
                if (n.left != null) q.add(n.left);
                if (n.right != null) q.add(n.right);
            }
            res.add(level);
        }
        return res;
    }
}
```
</details>

**Practice:** [LeetCode patterns, section 7](04-leetcode/patterns-tracker.md). Aim to write all of them without looking.
