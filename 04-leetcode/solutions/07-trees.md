# Solutions: trees

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Linked list](04-leetcode/solutions/06-linked-list.md) | [Heap](04-leetcode/solutions/08-heap.md) | [Theory: trees](03-dsa-and-interview/algorithms/trees.md)

Problems 226, 104 and 102 are answered on the [trees theory page](03-dsa-and-interview/algorithms/trees.md). This page answers the other rows. Code is LeetCode style and was compiled and run on JDK 25. `TreeNode` is the LeetCode class (`int val; TreeNode left, right;` with constructors `TreeNode(int)` and `TreeNode(int, TreeNode, TreeNode)`).

**Pattern cue for the whole section:** "for every node, combine the answers of the left and right subtree" is a post-order recursion. "Level by level" or "nearest to the root" is BFS with a queue. A BST adds the rule: left is smaller, right is larger, and an inorder walk is sorted.

### 543. Diameter of Binary Tree
**Cue:** the longest path through a node is `left depth + right depth`. The best path may not pass through the root, so track the maximum at every node.
**Brute force:** compute the depth of both sides at every node, O(n^2) on a skewed tree. **Optimal:** one post-order pass, O(n) time, O(h) space for the recursion (h is the tree height).
```java
class Solution {
    private int best;
    public int diameterOfBinaryTree(TreeNode root) { best = 0; depth(root); return best; }
    private int depth(TreeNode n) {
        if (n == null) return 0;
        int l = depth(n.left), r = depth(n.right);
        best = Math.max(best, l + r);            // path through this node, counted in edges
        return 1 + Math.max(l, r);
    }
}
```
**Dry run:** `[1,2,3,4,5]`. Node 2 has depths 1 and 1, so best is 2. The root has depths 2 and 1, so best is 3 (path 4-2-1-3).
[LeetCode 543](https://leetcode.com/problems/diameter-of-binary-tree/)

### 110. Balanced Binary Tree
**Cue:** every node must have subtree heights differing by at most 1. Return the height, and use -1 as a "already unbalanced" signal so you can stop early.
**Brute force:** compute heights at every node separately, O(n^2) worst case. **Optimal:** one pass, O(n) time, O(h) space.
```java
class Solution {
    public boolean isBalanced(TreeNode root) { return height(root) >= 0; }
    private int height(TreeNode n) {
        if (n == null) return 0;
        int l = height(n.left); if (l < 0) return -1;
        int r = height(n.right); if (r < 0) return -1;
        return Math.abs(l - r) > 1 ? -1 : 1 + Math.max(l, r);
    }
}
```
**Dry run:** a left chain `1 -> 2 -> 3` (`[1,2,null,3]`). Node 3 has height 1, node 2 has height 2 (children 1 and 0, difference 1 is fine). The root sees heights 2 and 0, difference 2, returns -1, so the answer is false.
[LeetCode 110](https://leetcode.com/problems/balanced-binary-tree/)

### 100. Same Tree
**Cue:** two trees are the same if the roots match and both subtrees match, recursively.
**Brute force:** serialise both and compare strings, also O(n). **Optimal:** parallel recursion, O(n) time, O(h) space.
```java
class Solution {
    public boolean isSameTree(TreeNode p, TreeNode q) {
        if (p == null || q == null) return p == q;      // both null is true, only one null is false
        return p.val == q.val && isSameTree(p.left, q.left) && isSameTree(p.right, q.right);
    }
}
```
**Dry run, same values and different shape:** `[1,2]` and `[1,null,2]`. The roots match. Left children are 2 and null, so `p == q` is false.
[LeetCode 100](https://leetcode.com/problems/same-tree/)

### 572. Subtree of Another Tree
**Cue:** `sub` is a subtree if it equals the tree rooted at some node of `root`. Reuse the same-tree check at every node.
**Brute force and optimal for interviews:** O(m n) time, O(h) space, where m and n are the node counts. (Serialising both trees and matching strings, or hashing subtrees, gets O(m + n).)
```java
class Solution {
    public boolean isSubtree(TreeNode root, TreeNode sub) {
        if (root == null) return false;
        return same(root, sub) || isSubtree(root.left, sub) || isSubtree(root.right, sub);
    }
    private boolean same(TreeNode a, TreeNode b) {
        if (a == null || b == null) return a == b;
        return a.val == b.val && same(a.left, b.left) && same(a.right, b.right);
    }
}
```
**Dry run, partial match:** `root = [1,1]`, `sub = [1]`. At the root, `same` fails because the root has a left child while `sub` does not. The recursion then reaches the left child `1`, which has no children, so `same` is true.
[LeetCode 572](https://leetcode.com/problems/subtree-of-another-tree/)

### 235. Lowest Common Ancestor of a Binary Search Tree
**Cue:** in a BST, if both targets are smaller go left, if both larger go right, otherwise this node splits them and is the answer.
**Brute force:** find both root paths and compare, O(n). **Optimal:** one walk, O(h) time, O(1) space.
```java
class Solution {
    public TreeNode lowestCommonAncestor(TreeNode root, TreeNode p, TreeNode q) {
        while (root != null) {
            if (p.val < root.val && q.val < root.val) root = root.left;
            else if (p.val > root.val && q.val > root.val) root = root.right;
            else return root;
        }
        return null;
    }
}
```
**Dry run, a node is its own ancestor:** BST `[6,2,8,0,4,7,9,null,null,3,5]`, p=2, q=4. At 6 both are smaller, go to 2. At 2, p is not smaller and q=4 is larger, so 2 is returned.
[LeetCode 235](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/)

### 236. Lowest Common Ancestor of a Binary Tree
**Cue:** no ordering, so search both sides. If p is found in one subtree and q in the other, this node is the LCA.
**Brute force:** store the path from the root to each node and compare, O(n) time and space. **Optimal:** one recursion, O(n) time, O(h) space.
```java
class Solution {
    public TreeNode lowestCommonAncestor(TreeNode root, TreeNode p, TreeNode q) {
        if (root == null || root == p || root == q) return root;
        TreeNode l = lowestCommonAncestor(root.left, p, q);
        TreeNode r = lowestCommonAncestor(root.right, p, q);
        return l != null && r != null ? root : (l != null ? l : r);
    }
}
```
**Dry run, p above q:** tree `[3,5,1,6,2,0,8,null,null,7,4]`, p=5, q=4. The search returns 5 as soon as it reaches node 5, and never goes below it. The right side returns null, so the answer is 5. This is correct because a node may be its own ancestor.
[LeetCode 236](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/)

### 199. Binary Tree Right Side View
**Cue:** "what you see from the right" is the last node of each level. Level-order BFS.
**Brute force:** the same BFS storing every level, then taking the last. **Optimal:** O(n) time, O(w) space (w is the maximum width).
```java
class Solution {
    public List<Integer> rightSideView(TreeNode root) {
        List<Integer> out = new ArrayList<>();
        if (root == null) return out;
        Queue<TreeNode> q = new ArrayDeque<>();
        q.add(root);
        while (!q.isEmpty()) {
            for (int i = q.size(); i > 0; i--) {         // i counts down; i == 1 is the last node of the level
                TreeNode n = q.poll();
                if (i == 1) out.add(n.val);
                if (n.left != null) q.add(n.left);
                if (n.right != null) q.add(n.right);
            }
        }
        return out;
    }
}
```
**Dry run, a left-only deeper level:** `[1,2,3,null,5,null,4]`. Level 1: 1. Level 2: 2, 3, last is 3. Level 3: 5, 4, last is 4. Result `[1,3,4]`. If the right branch is shorter, the left branch shows through on the deeper levels, which BFS handles without extra code.
[LeetCode 199](https://leetcode.com/problems/binary-tree-right-side-view/)

### 98. Validate Binary Search Tree
**Cue:** every node must be inside a `(lo, hi)` range inherited from all its ancestors, not only its parent.
**Brute force:** for each node, check all nodes in its subtrees, O(n^2). **Optimal:** pass bounds down, O(n) time, O(h) space. (An inorder walk that checks strictly increasing values also works.)
```java
class Solution {
    public boolean isValidBST(TreeNode root) { return ok(root, null, null); }
    private boolean ok(TreeNode n, Integer lo, Integer hi) {
        if (n == null) return true;
        if (lo != null && n.val <= lo) return false;     // duplicates are not allowed
        if (hi != null && n.val >= hi) return false;
        return ok(n.left, lo, n.val) && ok(n.right, n.val, hi);
    }
}
```
`Integer` bounds avoid a bug where `Integer.MIN_VALUE` or `MAX_VALUE` is a real node value.
**Dry run, the classic trap:** `[5,1,4,null,null,3,6]`. Node 3 is the left child of 4, which is fine against its parent, but its range is `(5, 4)` from the ancestors, and `3 <= 5` fails. A parent-only check wrongly returns true.
[LeetCode 98](https://leetcode.com/problems/validate-binary-search-tree/)

### 230. Kth Smallest Element in a BST
**Cue:** inorder traversal of a BST is sorted, so stop at the kth node visited.
**Brute force:** collect all values and sort, O(n log n). **Optimal:** iterative inorder with early stop, O(h + k) time, O(h) space.
```java
class Solution {
    public int kthSmallest(TreeNode root, int k) {
        Deque<TreeNode> st = new ArrayDeque<>();
        TreeNode cur = root;
        while (cur != null || !st.isEmpty()) {
            while (cur != null) { st.push(cur); cur = cur.left; }
            cur = st.pop();
            if (--k == 0) return cur.val;
            cur = cur.right;
        }
        throw new IllegalArgumentException("k is larger than the tree size");
    }
}
```
**Dry run:** `[3,1,4,null,2]`, k=1. Push 3 then 1. Pop 1, `--k` is 0, return 1. If the tree is modified often and kth queries repeat, store subtree sizes in each node.
[LeetCode 230](https://leetcode.com/problems/kth-smallest-element-in-a-bst/)

### 105. Construct Binary Tree from Preorder and Inorder Traversal
**Cue:** preorder gives the root first. The root's position in inorder splits the left and right subtrees.
**Brute force:** scan inorder for the root each time, O(n^2). **Optimal:** map value to inorder index, O(n) time, O(n) space.
```java
class Solution {
    private final Map<Integer, Integer> pos = new HashMap<>();
    private int pre;
    public TreeNode buildTree(int[] preorder, int[] inorder) {
        pos.clear(); pre = 0;
        for (int i = 0; i < inorder.length; i++) pos.put(inorder[i], i);
        return build(preorder, 0, inorder.length - 1);
    }
    private TreeNode build(int[] preorder, int lo, int hi) {
        if (lo > hi) return null;
        TreeNode root = new TreeNode(preorder[pre++]);
        int mid = pos.get(root.val);
        root.left = build(preorder, lo, mid - 1);       // build left before right: preorder order
        root.right = build(preorder, mid + 1, hi);
        return root;
    }
}
```
This needs unique values, which the problem guarantees.
**Dry run:** preorder `[3,9,20,15,7]`, inorder `[9,3,15,20,7]`. Root 3 at inorder index 1. Left range `[0,0]` takes the next preorder value 9. Right range `[2,4]` takes 20, whose left is 15 and right is 7.
[LeetCode 105](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/)

### 124. Binary Tree Maximum Path Sum
**Cue:** like diameter, but with values. At each node the best path bending there is `val + left gain + right gain`. Return only one side upward, because a path cannot fork.
**Brute force:** try every pair of nodes, O(n^2) or worse. **Optimal:** one post-order pass, O(n) time, O(h) space.
```java
class Solution {
    private int best;
    public int maxPathSum(TreeNode root) { best = Integer.MIN_VALUE; gain(root); return best; }
    private int gain(TreeNode n) {
        if (n == null) return 0;
        int l = Math.max(0, gain(n.left)), r = Math.max(0, gain(n.right));   // drop negative branches
        best = Math.max(best, n.val + l + r);
        return n.val + Math.max(l, r);
    }
}
```
**Dry run, negatives:** `[-10,9,20,null,null,15,7]`. Node 20 gives gains 15 and 7, best 42, and returns 35. The root has `-10 + 9 + 35 = 34`, less than 42. Answer 42. For `[-3]`, `best` starts at `MIN_VALUE` (not 0), so the answer is -3.
[LeetCode 124](https://leetcode.com/problems/binary-tree-maximum-path-sum/)

### 297. Serialize and Deserialize Binary Tree
**Cue:** a preorder walk that also writes a marker for each null child can be read back in the same order.
**Brute force:** none that is simpler. **Optimal:** O(n) time and space for both directions.
```java
class Codec {
    public String serialize(TreeNode root) {
        StringBuilder sb = new StringBuilder();
        write(root, sb);
        return sb.toString();
    }
    private void write(TreeNode n, StringBuilder sb) {
        if (n == null) { sb.append("#,"); return; }
        sb.append(n.val).append(',');
        write(n.left, sb);
        write(n.right, sb);
    }
    public TreeNode deserialize(String data) {
        Deque<String> parts = new ArrayDeque<>(Arrays.asList(data.split(",")));
        return read(parts);
    }
    private TreeNode read(Deque<String> parts) {
        String s = parts.poll();
        if (s.equals("#")) return null;
        TreeNode n = new TreeNode(Integer.parseInt(s));
        n.left = read(parts);
        n.right = read(parts);
        return n;
    }
}
```
**Dry run:** `[1,2,3,null,null,4,5]` becomes `1,2,#,#,3,4,#,#,5,#,#,`. Reading it back: 1, then left 2 (both children `#`), then right 3 with left 4 and right 5. An empty tree becomes `#,` and reads back as null. Very deep trees can overflow the recursion stack, so say that and offer a level-order version if asked.
[LeetCode 297](https://leetcode.com/problems/serialize-and-deserialize-binary-tree/)
