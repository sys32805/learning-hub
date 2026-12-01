# Java output and trick questions

**Level:** SDE-2 / SDE-3
**Related:** [Senior Java Q&A](03-dsa-and-interview/concepts/java-senior-qa-bank.md) | [OOPs tricks](03-dsa-and-interview/oops/polymorphism-tricks.md) | [Collections](03-dsa-and-interview/concepts/collections.md)

Cover the answer, predict the output, then explain **why**. Interviewers care about the reasoning.

---

## 1. Strings and equality
```java
String a = "hi";
String b = "hi";
String c = new String("hi");
System.out.println(a == b);              // true  (same pooled literal)
System.out.println(a == c);              // false (new object on the heap)
System.out.println(a == c.intern());     // true
System.out.println(a.equals(c));         // true
```
```java
String s = "a" + "b";
String t = "ab";
System.out.println(s == t);              // true: compile-time constant folding
String x = "a";
String y = x + "b";
System.out.println(y == t);              // false: computed at run time
final String fx = "a";
System.out.println((fx + "b") == t);     // true: fx is a constant variable
```

## 2. Integer cache and boxing
```java
Integer a = 127, b = 127;
Integer c = 128, d = 128;
System.out.println(a == b);              // true  (cache -128..127)
System.out.println(c == d);              // false (different objects)
System.out.println(c.equals(d));         // true
```
```java
Long l = 127L;
System.out.println(l.equals(127));       // false: 127 is boxed to Integer, types differ
```
```java
List<Integer> list = new ArrayList<>(List.of(1, 2, 3));
list.remove(1);                          // removes INDEX 1 -> [1, 3]
list.remove(Integer.valueOf(1));         // removes VALUE 1 -> [3]
```
```java
Integer n = null;
int m = n;                               // NullPointerException (unboxing null)
```

## 3. Numeric surprises
```java
System.out.println(0.1 + 0.2);                       // 0.30000000000000004
System.out.println(0.1 + 0.2 == 0.3);                // false
System.out.println(new BigDecimal("0.1").add(new BigDecimal("0.2")));  // 0.3 (use string constructor)
System.out.println(Integer.MAX_VALUE + 1);           // -2147483648 (overflow, no exception)
System.out.println(Math.abs(Integer.MIN_VALUE));     // -2147483648
System.out.println(5 / 2);                           // 2
System.out.println(-5 / 2);                          // -2 (truncates toward zero)
System.out.println(-5 % 3);                          // -2 (sign follows the dividend)
System.out.println(Math.floorMod(-5, 3));            // 1
System.out.println((byte) 200);                      // -56
System.out.println('a' + 1);                         // 98 (int)
System.out.println((char) ('a' + 1));                // b
System.out.println("" + 'a' + 1);                    // a1
System.out.println('a' + 'b' + "c");                 // 195c
System.out.println(1.0 / 0);                         // Infinity
System.out.println(0.0 / 0 == 0.0 / 0);              // false (NaN != NaN)
```
```java
int i = 5;
i = i++ + ++i;                                       // 5 + 7 = 12
int j = 0;
j = j++;                                             // j stays 0
short s = 1;  s += 1;                                // compiles (compound assignment casts)
// s = s + 1;                                        // does not compile (int to short)
```

## 4. try / catch / finally
```java
static int f() {
    try { return 1; }
    finally { System.out.println("finally"); }       // prints, then returns 1
}
static int g() {
    try { throw new RuntimeException(); }
    catch (Exception e) { return 1; }
    finally { return 2; }                            // returns 2, finally overrides and swallows
}
static int h() {
    int x = 1;
    try { return x; }
    finally { x = 99; }                              // returns 1 (value was already copied)
}
```
- `finally` does not run after `System.exit()` or if the JVM dies.
- If both `try` and `finally` throw, the exception from `finally` wins (the first is lost). With try-with-resources the first is kept and the close error is "suppressed".

## 5. Static, init order, inheritance
```java
class Parent {
    static { System.out.println("P static"); }
    { System.out.println("P instance"); }
    Parent() { System.out.println("P ctor"); show(); }
    void show() { System.out.println("P show"); }
}
class Child extends Parent {
    static { System.out.println("C static"); }
    int v = 5;
    { System.out.println("C instance"); }
    Child() { System.out.println("C ctor"); }
    @Override void show() { System.out.println("C show v=" + v); }
}
new Child();
```
Output:
```text
P static
C static
P instance
P ctor
C show v=0        <- overridden method runs before Child's field is initialised
C instance
C ctor
```
Order: parent static, child static (once, at class load), then for each object: parent instance init and constructor, then child instance init and constructor. **Never call overridable methods from a constructor.**

```java
class A { static void m() { System.out.println("A"); } }
class B extends A { static void m() { System.out.println("B"); } }
A obj = new B();
obj.m();                                  // A: static methods are hidden, not overridden
```
```java
class A { String name = "A"; }
class B extends A { String name = "B"; }
A x = new B();
System.out.println(x.name);               // A: fields are resolved by reference type
```
```java
void print(Object o)  { System.out.println("Object"); }
void print(String s)  { System.out.println("String"); }
print(null);                              // String (most specific). With String and Integer overloads: compile error (ambiguous)
```
```java
void m(int a, long b)  { System.out.println("int,long"); }
void m(long a, int b)  { System.out.println("long,int"); }
m(1, 2);                                  // compile error: ambiguous
```
Overload resolution picks the method at compile time from the **reference type**. Overriding is chosen at run time from the **object type**.

## 6. equals and hashCode in collections
```java
class P { int id; P(int id) { this.id = id; }
  public boolean equals(Object o) { return o instanceof P p && p.id == id; } }   // no hashCode
Set<P> set = new HashSet<>();
set.add(new P(1));
System.out.println(set.contains(new P(1)));        // almost always false: different hash buckets
```
```java
List<String> names = new ArrayList<>(List.of("a", "b", "c"));
for (String n : names) if (n.equals("b")) names.remove(n);   // removing "b" (second last) does NOT throw!
// removing "a" would throw ConcurrentModificationException. The loop ends early because hasNext() sees size shrink.
```
```java
Map<String,Integer> m = new HashMap<>();
m.put(null, 1);  m.put(null, 2);
System.out.println(m.size());                      // 1 (one null key allowed)
new ConcurrentHashMap<String,Integer>().put(null, 1);   // NullPointerException
new TreeMap<String,Integer>().put(null, 1);              // NullPointerException (compareTo)
```
```java
List<Integer> a = Arrays.asList(1, 2, 3);
a.add(4);                                          // UnsupportedOperationException (fixed size)
List.of(1).add(2);                                 // UnsupportedOperationException (immutable)
```

## 7. Generics and arrays
```java
List<Object> lo = new ArrayList<String>();         // compile error: generics are invariant
List<? extends Number> ln = new ArrayList<Integer>();
// ln.add(1);                                      // compile error: cannot add to ? extends (read only)
Object[] arr = new String[1];
arr[0] = 1;                                        // ArrayStoreException (arrays are covariant)
List<String> l1 = new ArrayList<>();  List<Integer> l2 = new ArrayList<>();
System.out.println(l1.getClass() == l2.getClass());   // true (type erasure)
```
PECS: **P**roducer **E**xtends, **C**onsumer **S**uper.

## 8. Streams and lambdas
```java
Stream<Integer> s = Stream.of(1, 2, 3);
s.forEach(System.out::println);
s.forEach(System.out::println);          // IllegalStateException: stream already operated upon
```
```java
Stream.of(1, 2, 3).peek(x -> System.out.println("peek " + x));   // prints nothing: no terminal operation (lazy)
```
```java
int count = 0;
list.forEach(x -> count++);              // compile error: captured variables must be effectively final
```
```java
Map<Boolean, List<Integer>> parts = Stream.of(1,2,3,4).collect(Collectors.partitioningBy(x -> x % 2 == 0));
Collectors.toMap(k, v)                   // throws IllegalStateException on duplicate keys unless you give a merge function
```
```java
Optional.of(null);                       // NullPointerException. Use ofNullable.
Optional.ofNullable(x).orElse(expensive());      // expensive() ALWAYS runs. Use orElseGet(() -> expensive()).
```

## 9. Concurrency
```java
class Counter { int c; void inc() { c++; } }       // two threads x 1000 -> usually less than 2000 (not atomic)
```
```java
Thread t = new Thread(() -> System.out.println("run"));
t.run();                                           // runs in the CURRENT thread, no new thread
t.start();
t.start();                                         // IllegalThreadStateException (cannot restart)
```
```java
synchronized void a() { }                           // locks "this"
static synchronized void b() { }                    // locks the Class object: different lock than a()
```
```java
ExecutorService ex = Executors.newFixedThreadPool(2);
ex.submit(() -> { throw new RuntimeException("lost"); });   // exception is swallowed inside the Future
// use execute() or check future.get() to see the error. Forgetting ex.shutdown() keeps the JVM alive.
```
`wait()` and `notify()` must be called while holding the monitor, or you get `IllegalMonitorStateException`. Always wait inside a `while` loop.

## 10. Misc
```java
System.out.println(Objects.equals(null, null));    // true
System.out.println("abc".substring(3));            // "" (no exception)
System.out.println("abc".substring(4));            // StringIndexOutOfBoundsException
char c = 65;                                        // 'A' (constant fits in char)
int[] a = {1, 2, 3};  int[] b = a.clone();  // shallow copy of the array; elements of object arrays are shared
System.out.println(a.equals(b));                    // false (reference); Arrays.equals(a, b) is true
public static void main(String... args) { }         // varargs form is valid
```
```java
class Singleton { private static Singleton i; static Singleton get() { if (i == null) i = new Singleton(); return i; } }
// not thread-safe: two threads can create two instances. See the volatile double-checked locking or enum version.
```

## How to practise
1. Run each snippet in your IDE, then **change one thing** and predict the new output.
2. Explain each answer in one sentence using the rule (constant pool, cache, erasure, covariance, and so on).
3. Write five new tricky snippets of your own from bugs you have seen.
