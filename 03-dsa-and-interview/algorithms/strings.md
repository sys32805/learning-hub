# Strings (interview)

**Goal:** anagrams, palindrome, sliding window on chars, KMP ideas, in-place transforms.

**Package:** [com.interview.string](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/algorithms/src/com/interview/string)

## Patterns

```java
// Frequency map
int[] freq = new int[26];
for (char c : s.toCharArray()) freq[c - 'a']++;

// Sliding window unique chars
Map<Character, Integer> last = new HashMap<>();
int left = 0, best = 0;
for (int right = 0; right < s.length(); right++) {
  char c = s.charAt(right);
  if (last.containsKey(c) && last.get(c) >= left) left = last.get(c) + 1;
  last.put(c, right);
  best = Math.max(best, right - left + 1);
}
```

## Start with these files

| File | GitHub |
|------|--------|
| `LongestPalindromeSubstring.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/string/LongestPalindromeSubstring.java) |
| `LongestSubstringWithoutRepetingCharacter.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/string/LongestSubstringWithoutRepetingCharacter.java) |
| `LongestSubstringWithKDistinctCharacters.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/string/LongestSubstringWithKDistinctCharacters.java) |
| `GroupAnagramsTogether.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/string/GroupAnagramsTogether.java) |
| `AnagramOfFirstAsSubstring.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/algorithms/src/com/interview/string/AnagramOfFirstAsSubstring.java) |

## Related

- [Sliding window concept](03-dsa-and-interview/concepts/sliding-window.md)  
- Next: [linked-list.md](03-dsa-and-interview/algorithms/linked-list.md)

---

## Deep dive: string problems

### Pattern chooser
| Clue | Pattern |
|------|---------|
| Anagram, permutation, frequency | `int[26]` count array or `HashMap` |
| Longest substring with a property | Sliding window (+ set or map) |
| Palindrome | Expand around centre O(n^2), or DP, or Manacher O(n) |
| Prefix queries, autocomplete | Trie |
| Pattern search | KMP O(n + m), Rabin-Karp rolling hash |
| Two strings, edit operations | DP table ([DP](03-dsa-and-interview/algorithms/dp.md)) |
| Parsing, nested brackets | Stack |
| Reverse words, in-place edits | Two pointers on `char[]` |

### Frequency array for anagrams
```java
boolean isAnagram(String s, String t) {
    if (s.length() != t.length()) return false;
    int[] cnt = new int[26];
    for (int i = 0; i < s.length(); i++) { cnt[s.charAt(i) - 'a']++; cnt[t.charAt(i) - 'a']--; }
    for (int c : cnt) if (c != 0) return false;
    return true;
}
// group anagrams: key = sorted chars, or the count array turned into a string
```

### Longest substring without repeating characters
```java
int lengthOfLongestSubstring(String s) {
    Map<Character, Integer> last = new HashMap<>();
    int best = 0, left = 0;
    for (int right = 0; right < s.length(); right++) {
        char c = s.charAt(right);
        if (last.containsKey(c) && last.get(c) >= left) left = last.get(c) + 1;
        last.put(c, right);
        best = Math.max(best, right - left + 1);
    }
    return best;
}
```

### Longest palindromic substring (expand around centre)
```java
String longestPalindrome(String s) {
    int start = 0, end = 0;
    for (int i = 0; i < s.length(); i++) {
        int a = expand(s, i, i), b = expand(s, i, i + 1);       // odd and even centres
        int len = Math.max(a, b);
        if (len > end - start) { start = i - (len - 1) / 2; end = i + len / 2; }
    }
    return s.substring(start, end + 1);
}
int expand(String s, int l, int r) {
    while (l >= 0 && r < s.length() && s.charAt(l) == s.charAt(r)) { l--; r++; }
    return r - l - 1;
}
```

### Java string facts that cause bugs
- `String` is immutable. Building with `+=` in a loop is O(n^2). Use `StringBuilder`.
- `s.charAt(i) - '0'` converts a digit char to an int.
- `s.split(",")` drops trailing empty strings. `split(",", -1)` keeps them. Special characters (`|`, `.`) need escaping in the regex.
- `String.valueOf(char[])`, `new String(chars)` and `String.join(",", list)`.
- `s.equals(t)` for content. `==` compares references (literals are pooled, `new String` is not).
- `s.chars()` gives an `IntStream`. `s.toCharArray()` copies.
- Use `Character.isLetterOrDigit` and `Character.toLowerCase` for palindromes with punctuation.
- Unicode: `length()` counts UTF-16 units, so emojis count as 2. Use `codePoints()` if it matters.

### Complexity reminders
- `substring` is O(k) (copies since Java 7u6). `indexOf` is O(n*m) worst case. `contains` is the same.
- Sorting a string is O(n log n). A count key avoids sorting (O(n)).

## Practice: cover the answer, then check
Try each problem on paper first. Say the approach and the complexity out loud, then open the answer. More string problems with written solutions: [arrays and hashing](04-leetcode/solutions/01-arrays-hashing.md) (anagrams) and [sliding window](04-leetcode/solutions/03-sliding-window.md). Code is LeetCode style and was compiled and run on JDK 25.

#### 14. Longest Common Prefix
Return the longest common prefix of an array of strings. What is the answer for `["flower","flow","flight"]`? ([LeetCode 14](https://leetcode.com/problems/longest-common-prefix/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Start with the first string as the prefix and shorten it until each other string starts with it. O(total characters) time, O(1) extra space. Answer: `"fl"`. If no string shares a first letter the prefix shrinks to `""`, and `startsWith("")` is true, so the loop stops.

```java
class Solution {
    public String longestCommonPrefix(String[] strs) {
        String prefix = strs[0];
        for (int i = 1; i < strs.length; i++) {
            while (!strs[i].startsWith(prefix)) prefix = prefix.substring(0, prefix.length() - 1);
        }
        return prefix;
    }
}
```
</details>

#### 387. First Unique Character in a String
Return the index of the first character that appears exactly once, or -1. What are the answers for `"leetcode"`, `"loveleetcode"` and `"aabb"`? ([LeetCode 387](https://leetcode.com/problems/first-unique-character-in-a-string/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Two passes: count every letter, then return the first index whose count is 1. O(n) time, O(1) space (26 counters, lowercase letters only). Answers: 0, 2, -1.

```java
class Solution {
    public int firstUniqChar(String s) {
        int[] cnt = new int[26];
        for (int i = 0; i < s.length(); i++) cnt[s.charAt(i) - 'a']++;
        for (int i = 0; i < s.length(); i++) if (cnt[s.charAt(i) - 'a'] == 1) return i;
        return -1;
    }
}
```
</details>

#### 5. Longest Palindromic Substring
Return the longest palindromic substring. What is a valid answer for `"babad"`? ([LeetCode 5](https://leetcode.com/problems/longest-palindromic-substring/))

<details>
<summary>Show answer: approach, code, complexity</summary>

Expand around each centre. Every palindrome has a centre that is either one character (odd length) or the gap between two characters (even length), so try both for each index. O(n²) time, O(1) space. (Manacher's algorithm is O(n) but rarely expected.) For `"babad"` both `"bab"` and `"aba"` are valid, this code returns `"bab"`.

```java
class Solution {
    public String longestPalindrome(String s) {
        int start = 0, end = 0;
        for (int c = 0; c < s.length(); c++) {
            int len = Math.max(expand(s, c, c), expand(s, c, c + 1));
            if (len > end - start + 1) {
                start = c - (len - 1) / 2;
                end = c + len / 2;
            }
        }
        return s.substring(start, end + 1);
    }

    private int expand(String s, int l, int r) {
        while (l >= 0 && r < s.length() && s.charAt(l) == s.charAt(r)) { l--; r++; }
        return r - l - 1;                                  // length of the palindrome found
    }
}
```
</details>

**Practice:** [LeetCode patterns, sections 1, 3, 4](04-leetcode/patterns-tracker.md).
