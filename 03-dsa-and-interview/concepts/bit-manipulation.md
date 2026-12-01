# Bit manipulation

**Idea:** Work with numbers in binary (`& | ^ << >>`).

**Your folder:** [bit_manipulation](https://github.com/sys32805/learning-hub/tree/main/03-dsa-and-interview/concepts/bit_manipulation)

---

## Decimal → binary (your code)

```java
package rohit.bit_manipulation;

public class NumToBinary {
  public static void main(String[] args) {
    int num  = 5;
    String binary = "";
    while(num > 0){
      binary = (num % 2) + binary;
      num = num / 2;
    }
    System.out.println(binary); // 101
  }
}
```

---

## Operators cheat sheet

| Op | Meaning |
|----|---------|
| `&` | AND |
| `\|` | OR |
| `^` | XOR |
| `<<` | left shift |
| `>>` | right shift |

## Other files

| File | GitHub |
|------|--------|
| `min.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/concepts/bit_manipulation/min.java) |
| `minBitFlips.java` | [Open](https://github.com/sys32805/learning-hub/blob/main/03-dsa-and-interview/concepts/bit_manipulation/minBitFlips.java) |

[Concepts home](03-dsa-and-interview/concepts/README.md)

---

## Deep dive: bit tricks interviewers use

| Goal | Expression |
|------|-----------|
| Check bit i | `(n >> i) & 1` |
| Set bit i | `n \| (1 << i)` |
| Clear bit i | `n & ~(1 << i)` |
| Toggle bit i | `n ^ (1 << i)` |
| Lowest set bit | `n & -n` |
| Clear lowest set bit | `n & (n - 1)` |
| Is power of two | `n > 0 && (n & (n - 1)) == 0` |
| Count set bits | `Integer.bitCount(n)` or loop `n &= n - 1` |
| Multiply / divide by 2^k | `n << k` / `n >> k` (use `>>>` for unsigned shift) |
| Swap without temp | `a ^= b; b ^= a; a ^= b` (don't do this in real code) |

### Problems and the idea
- **Single number** (others appear twice): XOR everything. `x ^ x = 0` and `x ^ 0 = x`.
- **Two single numbers**: XOR all gives `a ^ b`. Pick any set bit, split the numbers by that bit, XOR each group.
- **Missing number** in 0..n: XOR indexes and values, or `n(n+1)/2 - sum`.
- **Counting bits** for 0..n: `bits[i] = bits[i >> 1] + (i & 1)`.
- **Subsets** of n items: loop `mask` from 0 to `(1 << n) - 1`, bit j says whether item j is included.
- **Bitmask DP**: state is a set of visited items (travelling salesman for n up to about 20).
- **Reverse bits, hamming distance**: shifts with `&` and `^`.

### Java specifics
- `int` is 32-bit signed two's complement. `~n = -n - 1`. `-n = ~n + 1`.
- `>>` keeps the sign, `>>>` fills with zero. Shifts use only the low 5 bits of the count for `int` (and 6 for `long`), so `1 << 32 == 1`.
- Use `1L << i` when `i` can be 31 or more.
- `Integer.MIN_VALUE` has no positive counterpart. `Math.abs(Integer.MIN_VALUE)` is negative.
- Useful: `Integer.toBinaryString`, `Integer.highestOneBit`, `Integer.numberOfTrailingZeros`.

**Practice:** [LeetCode patterns, section 14](04-leetcode/patterns-tracker.md).
