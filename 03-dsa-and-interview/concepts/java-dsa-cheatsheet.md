# Java DSA cheat sheet (API and Big-O)

**Related:** [Collections](03-dsa-and-interview/concepts/collections.md) | [Advanced patterns](03-dsa-and-interview/algorithms/advanced-patterns.md) | [LeetCode patterns](04-leetcode/patterns-tracker.md)

Keep this open while you practise. In a timed round you must write these without looking up anything.

## 1. Big-O quick table
| n (input size) | Acceptable complexity | Typical technique |
|---------------|-----------------------|-------------------|
| up to 10 | O(n!) | permutations, brute force |
| up to 20 | O(2^n) | subsets, bitmask |
| up to 500 | O(n^3) | triple loop, Floyd-Warshall |
| up to 5,000 | O(n^2) | DP tables, pairs |
| up to 10^5 | O(n log n) | sort, heap, binary search, segment tree |
| up to 10^6 | O(n) | one pass, hash map, two pointers |
| up to 10^9 or more | O(log n) or O(1) | binary search, math |

Sorting O(n log n), binary search O(log n), hash lookup O(1) average, heap push or pop O(log n), BFS or DFS O(V + E), recursion depth uses O(depth) stack.

## 2. Arrays and strings
```java
int[] a = new int[n];            Arrays.fill(a, -1);
int[][] g = new int[r][c];       // rectangular, jagged also allowed
Arrays.sort(a);                  Arrays.sort(a, 0, k);
Integer[] b = ...;               Arrays.sort(b, Collections.reverseOrder());
Arrays.sort(pairs, (x, y) -> Integer.compare(x[0], y[0]));      // int[][] sorted by first column
int[] copy = Arrays.copyOf(a, n);   Arrays.copyOfRange(a, from, to);
Arrays.toString(a);   Arrays.deepToString(g);   Arrays.equals(a, b);
Arrays.stream(a).sum();   .max().getAsInt();   .boxed().collect(Collectors.toList());
List<Integer> list = Arrays.stream(a).boxed().toList();
int[] back = list.stream().mapToInt(Integer::intValue).toArray();

String s = ...;  s.length();  s.charAt(i);  s.substring(i, j);  s.indexOf("x");  s.toCharArray();
char[] cs = s.toCharArray(); Arrays.sort(cs); new String(cs);
StringBuilder sb = new StringBuilder(); sb.append(x).append(y); sb.reverse(); sb.insert(0, c); sb.setLength(0); sb.toString();
Integer.parseInt("12");  Integer.valueOf(12);  String.valueOf(12);  Integer.toBinaryString(n);  Long.parseLong(s);
Character.isDigit(c);  Character.isLetter(c);  Character.getNumericValue(c);  c - '0';  (char)('a' + i);
```

## 3. Collections you need
```java
List<Integer> list = new ArrayList<>();      list.add(x); list.get(i); list.set(i, v); list.remove(list.size() - 1); Collections.sort(list); Collections.reverse(list);
Map<K,V> map = new HashMap<>();              map.put(k, v); map.get(k); map.getOrDefault(k, 0); map.containsKey(k); map.merge(k, 1, Integer::sum); map.computeIfAbsent(k, x -> new ArrayList<>()).add(v);
for (Map.Entry<K,V> e : map.entrySet()) { e.getKey(); e.getValue(); }
Set<Integer> set = new HashSet<>();          set.add(x); set.contains(x); set.remove(x);
TreeMap<Integer,String> tm = new TreeMap<>();  tm.firstKey(); tm.lastKey(); tm.floorKey(x); tm.ceilingKey(x); tm.headMap(x); tm.tailMap(x); tm.pollFirstEntry();
Deque<Integer> dq = new ArrayDeque<>();      dq.push(x); dq.pop(); dq.peek(); dq.offerLast(x); dq.pollFirst();
Queue<int[]> q = new ArrayDeque<>();         q.offer(new int[]{r, c}); q.poll(); q.isEmpty(); q.size();
PriorityQueue<Integer> minHeap = new PriorityQueue<>();
PriorityQueue<Integer> maxHeap = new PriorityQueue<>(Collections.reverseOrder());
PriorityQueue<int[]> pq = new PriorityQueue<>((x, y) -> Integer.compare(x[1], y[1]));
```

## 4. Comparators
```java
Comparator<Person> byAgeThenName = Comparator.comparingInt(Person::age).thenComparing(Person::name);
list.sort(byAgeThenName.reversed());
list.sort(Comparator.comparing(Person::name, String.CASE_INSENSITIVE_ORDER));
// NEVER: (a, b) -> a - b   (overflow). Use Integer.compare(a, b).
```

## 5. Math helpers
```java
Math.max / min / abs / pow / sqrt / floorMod / floorDiv / ceil / round / log
(a + b - 1) / b                    // integer ceil division
long x = (long) a * b;             // widen BEFORE multiplying
Math.addExact(a, b)                // throws on overflow
int mod = 1_000_000_007;           // answers "modulo 10^9+7": take % after every add and multiply
Integer.MAX_VALUE, Integer.MIN_VALUE, Long.MAX_VALUE
gcd: int gcd(int a, int b) { return b == 0 ? a : gcd(b, a % b); }
```

## 6. Common loops
```java
// 4-direction grid walk
int[][] dirs = {{1,0},{-1,0},{0,1},{0,-1}};
for (int[] d : dirs) { int nr = r + d[0], nc = c + d[1]; if (nr < 0 || nc < 0 || nr >= R || nc >= C) continue; ... }

// subsets by bitmask
for (int mask = 0; mask < (1 << n); mask++) for (int i = 0; i < n; i++) if ((mask >> i & 1) == 1) { ... }

// reading input fast (when a platform needs stdin)
BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
StringTokenizer st = new StringTokenizer(br.readLine());
```

## 7. Interview-round habits
1. Repeat the problem and ask about constraints, duplicates, negative values, empty input, and whether you may mutate the input.
2. State a brute force and its complexity first, then improve.
3. Name the pattern out loud ("sliding window because contiguous and positive").
4. Code with clear names. Don't write long comments, but narrate.
5. Test with the sample, then an edge case, by hand.
6. State final time and space complexity.
7. If stuck: shrink the problem, try a small example, ask for a hint early rather than late.
