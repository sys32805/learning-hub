# Solutions: tries

**Back:** [Patterns and tracker](04-leetcode/patterns-tracker.md) | [Backtracking](04-leetcode/solutions/09-backtracking.md) | [Graphs](04-leetcode/solutions/11-graphs.md) | [Theory: advanced patterns](03-dsa-and-interview/algorithms/advanced-patterns.md)

Problem 208 (Implement Trie) is answered on the [advanced patterns page](03-dsa-and-interview/algorithms/advanced-patterns.md). This page answers the other two rows. Code is LeetCode style and was compiled and run on JDK 25.

**Pattern cue for the whole section:** "prefix", "starts with", or "many words searched against one board". A trie stores shared prefixes once, so a prefix check costs O(length of the prefix), not O(number of words).

### 211. Design Add and Search Words Data Structure
**Cue:** a trie where the search word may contain `.` meaning "any letter". On a `.`, try every child.
**Brute force:** a list of words and a regex match per search, O(words * length). **Optimal:** trie, O(length) for add, and for search O(length) without dots and up to O(26^dots * length) in the worst case.
```java
class WordDictionary {
    private static class Node { Node[] next = new Node[26]; boolean end; }
    private final Node root = new Node();

    public void addWord(String word) {
        Node cur = root;
        for (char ch : word.toCharArray()) {
            int i = ch - 'a';
            if (cur.next[i] == null) cur.next[i] = new Node();
            cur = cur.next[i];
        }
        cur.end = true;
    }

    public boolean search(String word) { return find(word, 0, root); }

    private boolean find(String w, int i, Node n) {
        if (i == w.length()) return n.end;               // reaching the end is not enough, the word must end here
        char ch = w.charAt(i);
        if (ch == '.') {
            for (Node child : n.next) if (child != null && find(w, i + 1, child)) return true;
            return false;
        }
        Node child = n.next[ch - 'a'];
        return child != null && find(w, i + 1, child);
    }
}
```
**Dry run:** add `bad`, `dad`, `mad`. `search("pad")` is false (no `p` child). `search("bad")` is true. `search(".ad")` is true (tries `b`, finds `ad`). `search("b..")` is true. `search("ba")` is false, because the path exists but no word ends there.
[LeetCode 211](https://leetcode.com/problems/design-add-and-search-words-data-structure/)

### 212. Word Search II
**Cue:** many words on one grid. Searching for each word separately repeats the same walks. Put all words in a trie and run one DFS per cell that follows the trie, so a branch that matches no word prefix is cut at once.
**Brute force:** run Word Search (79) once per word, O(words * m n 3^L). **Optimal:** one DFS with the trie, O(m n 3^L) in the worst case and much faster in practice. Space is the total trie size.
```java
class Solution {
    private static class Node { Node[] next = new Node[26]; String word; }

    public List<String> findWords(char[][] board, String[] words) {
        Node root = new Node();
        for (String w : words) {
            Node cur = root;
            for (char ch : w.toCharArray()) {
                int i = ch - 'a';
                if (cur.next[i] == null) cur.next[i] = new Node();
                cur = cur.next[i];
            }
            cur.word = w;                                  // store the whole word at its last node
        }
        List<String> out = new ArrayList<>();
        for (int r = 0; r < board.length; r++)
            for (int c = 0; c < board[0].length; c++) dfs(board, r, c, root, out);
        return out;
    }

    private void dfs(char[][] b, int r, int c, Node parent, List<String> out) {
        if (r < 0 || c < 0 || r >= b.length || c >= b[0].length) return;
        char ch = b[r][c];
        if (ch == '#' || parent.next[ch - 'a'] == null) return;
        Node n = parent.next[ch - 'a'];
        if (n.word != null) { out.add(n.word); n.word = null; }   // clear it so the word is reported once
        b[r][c] = '#';
        dfs(b, r + 1, c, n, out); dfs(b, r - 1, c, n, out);
        dfs(b, r, c + 1, n, out); dfs(b, r, c - 1, n, out);
        b[r][c] = ch;
    }
}
```
**Dry run:** board `[[o,a,a,n],[e,t,a,e],[i,h,k,r],[i,f,l,v]]`, words `oath, pea, eat, rain`. Result `[oath, eat]`. `pea` and `rain` are cut early because no path spells their prefixes. If the same word can be reached by two paths it is still added once.
[LeetCode 212](https://leetcode.com/problems/word-search-ii/)
