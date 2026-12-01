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

**Practice:** [LeetCode patterns, sections 1, 3, 4](04-leetcode/patterns-tracker.md).
