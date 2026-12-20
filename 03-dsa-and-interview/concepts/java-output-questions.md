# Java output and trick questions

**Level:** SDE-2 / SDE-3
**Related:** [Senior Java Q&A](03-dsa-and-interview/concepts/java-senior-qa-bank.md) | [OOPs tricks](03-dsa-and-interview/oops/polymorphism-tricks.md) | [Collections](03-dsa-and-interview/concepts/collections.md)

**How to use this page.** Every section starts with questions. Read the code, decide the output in your head, then click an option. The explanation names the rule. Under each quiz, a hidden block ("Show all snippets with answers") holds the full code with the result written next to each line, so there is always an answer to open.

**Java version.** All answers were run on JDK 25. Unless a question says otherwise, the behaviour is the same on Java 8 to 25. Version-dependent points are named where they appear (for example, pattern matching for `instanceof` needs Java 16 or later, `Math.absExact` needs Java 15, and `List.of` and `Map.of` need Java 9, so the samples that use them do not compile on Java 8). Interviewers care about the reasoning, so explain the rule out loud.

---

## 1. Strings and equality
```quiz
Q: What does this print?
> String a = "hi";
> String b = "hi";
> String c = new String("hi");
> System.out.println((a == b) + " " + (a == c) + " " + (a == c.intern()));
- true true true
+ true false true
- false false true
- true false false
? Identical literals share one pooled object, so `a == b`. `new String("hi")` always creates a separate heap object, so `a == c` is false. `intern()` returns the pooled instance, so the last comparison is true. `==` compares references, `equals` compares content.

Q: What does this print?
> String t = "ab";
> String x = "a";
> String y = x + "b";
> final String fx = "a";
> System.out.println((y == t) + " " + ((fx + "b") == t));
- true true
- true false
+ false true
- false false
? `y` is built at run time, so it is a new object. `fx` is a final variable with a constant initialiser (a constant variable), so `fx + "b"` is folded to the constant `"ab"` at compile time and shares the pooled literal. Without `final`, `x + "b"` is not a constant.
```
<details>
<summary>Show all snippets with answers (section 1)</summary>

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
</details>

## 2. Integer cache and boxing
```quiz
Q: What does this print?
> Integer a = 127, b = 127;
> Integer c = 128, d = 128;
> System.out.println((a == b) + " " + (c == d) + " " + c.equals(d));
- true true true
+ true false true
- false false true
- true false false
? `Integer.valueOf` caches the values -128 to 127, so the first two boxes are the same object. 128 is outside the default cache, so `c` and `d` are different objects. The Java Language Specification guarantees only that -128 to 127 are cached. The upper bound can be raised with `-XX:AutoBoxCacheMax`, so never rely on `==` for boxed values. Use `equals`.

Q: What does this print?
> Long l = 127L;
> System.out.println(l.equals(127));
- true
+ false
- It does not compile
- It throws a ClassCastException
? The literal `127` is boxed to `Integer`. `Long.equals` returns false for any argument that is not a `Long`, even when the numeric value is the same.

Q: What is `list` after these lines?
> List<Integer> list = new ArrayList<>(List.of(1, 2, 3));
> list.remove(1);
> list.remove(Integer.valueOf(1));
+ [3]
- [2, 3]
- [1, 3]
- [1]
? `remove(1)` with an `int` argument calls `remove(int index)` and removes the element at index 1 (the value 2), leaving `[1, 3]`. `remove(Integer.valueOf(1))` calls `remove(Object)` and removes the value 1, leaving `[3]`.

Q: What happens here?
> Integer n = null;
> int m = n;
- m is 0
- It does not compile
+ It throws a NullPointerException
- It throws a ClassCastException
? Assigning an `Integer` to an `int` unboxes it by calling `n.intValue()`. On `null` that is a `NullPointerException`. Watch for this when a `Map.get` returns null and you assign it to a primitive.
```
<details>
<summary>Show all snippets with answers (section 2)</summary>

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
</details>

## 3. Numeric surprises
```quiz
Q: What does this print?
> System.out.println(0.1 + 0.2 == 0.3);
- true
+ false
- It does not compile
- It throws an ArithmeticException
? `0.1` and `0.2` have no exact binary representation. The sum is `0.30000000000000004`, which is not equal to `0.3`. Compare with a tolerance, or use `BigDecimal` built from a string (`new BigDecimal("0.1")`) for money.

Q: What does this print?
> System.out.println(Integer.MAX_VALUE + 1);
- 2147483648
+ -2147483648
- It throws an ArithmeticException
- 0
? `int` arithmetic wraps around silently on overflow. Use `Math.addExact` to get an `ArithmeticException` instead, or `long` for wider range.

Q: What does this print?
> System.out.println((-5 / 2) + " " + (-5 % 3) + " " + Math.floorMod(-5, 3));
- -3 1 1
- -2 1 2
+ -2 -2 1
- -3 -2 1
? Integer division truncates toward zero, so `-5 / 2` is -2. The sign of `%` follows the dividend, so `-5 % 3` is -2. `Math.floorMod` returns a result with the sign of the divisor, so it gives 1. Use it for array wrap-around indexes.

Q: What does this print?
> System.out.println('a' + 'b' + "c");
- abc
+ 195c
- a98c
- 195
? Evaluation is left to right. `'a' + 'b'` is `int` addition (97 + 98 = 195), and only then does `+ "c"` turn it into a string. `"" + 'a' + 'b'` would print `ab`.

Q: What is the value of `i` after this?
> int i = 5;
> i = i++ + ++i;
- 10
- 11
+ 12
- 13
? `i++` yields 5 and makes `i` 6. `++i` makes `i` 7 and yields 7. The sum 5 + 7 = 12 is then assigned to `i`, replacing the 7.

Q: Which line does not compile?
> short s = 1;
> s += 1;          // line A
> s = s + 1;       // line B
- Line A
+ Line B
- Both
- Neither
? `s + 1` is an `int`, and narrowing it to `short` needs a cast. The compound assignment `+=` includes an implicit cast, so line A compiles.

Q: What does this print?
> System.out.println(Math.abs(Integer.MIN_VALUE));
- 2147483648
+ -2147483648
- It throws an ArithmeticException
- 0
? There is no positive `int` equal to 2147483648, so negation overflows back to `MIN_VALUE`. Java 15 added `Math.absExact`, which throws instead.
```
<details>
<summary>Show all snippets with answers (section 3)</summary>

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
</details>

## 4. try / catch / finally
```quiz
Q: What does `g()` return?
> static int g() {
>     try { throw new RuntimeException(); }
>     catch (Exception e) { return 1; }
>     finally { return 2; }
> }
- 1
+ 2
- It throws a RuntimeException
- It does not compile
? The `finally` block always runs last, and a `return` there replaces the pending return value (and would also discard a pending exception). `javac -Xlint:finally` warns about it. Never return from `finally`.

Q: What does `h()` return?
> static int h() {
>     int x = 1;
>     try { return x; }
>     finally { x = 99; }
> }
+ 1
- 99
- 0
- It does not compile
? The return value (1) is copied before `finally` runs. Changing the local variable afterwards does not change the value being returned. If the value were a mutable object, changes to the object itself would be visible.
```
<details>
<summary>Show all snippets with answers (section 4)</summary>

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
</details>

## 5. Static, init order, inheritance
```quiz
Q: What is the output order of `new Child();`?
> class Parent {
>     static { System.out.println("P static"); }
>     { System.out.println("P instance"); }
>     Parent() { System.out.println("P ctor"); show(); }
>     void show() { System.out.println("P show"); }
> }
> class Child extends Parent {
>     static { System.out.println("C static"); }
>     int v = 5;
>     { System.out.println("C instance"); }
>     Child() { System.out.println("C ctor"); }
>     @Override void show() { System.out.println("C show v=" + v); }
> }
+ P static, C static, P instance, P ctor, C show v=0, C instance, C ctor
- P static, C static, P instance, P ctor, C show v=5, C instance, C ctor
- P static, P instance, P ctor, P show, C static, C instance, C ctor
- C static, P static, P instance, P ctor, C show v=0, C instance, C ctor
? Static initialisers run once at class initialisation, parent first. Then for each object: parent instance initialisers and constructor, then the child's. The parent constructor calls the overridden `show()` before `Child`'s field `v` is assigned, so it sees the default 0. Never call overridable methods from a constructor.

Q: What does this print?
> class A { static void m() { System.out.println("A"); } }
> class B extends A { static void m() { System.out.println("B"); } }
> A obj = new B();
> obj.m();
+ A
- B
- It does not compile
- It throws an error at run time
? Static methods are hidden, not overridden. The call is bound at compile time using the declared type `A`. Calling a static method through an instance reference compiles, but it is misleading style.

Q: What does this print?
> class A { String name = "A"; }
> class B extends A { String name = "B"; }
> A x = new B();
> System.out.println(x.name);
+ A
- B
- null
- It does not compile
? Fields are not polymorphic. Field access uses the declared type of the reference (`A`). Only instance methods are chosen by the run-time type.

Q: What happens here?
> void print(Object o) { System.out.println("Object"); }
> void print(String s) { System.out.println("String"); }
> print(null);
- Object
+ String
- It does not compile (ambiguous)
- NullPointerException
? Overload resolution picks the most specific applicable method at compile time. `String` is more specific than `Object`. If the overloads were `String` and `Integer`, neither is more specific and the call would not compile (reference is ambiguous).

Q: What happens here?
> void m(int a, long b)  { System.out.println("int,long"); }
> void m(long a, int b)  { System.out.println("long,int"); }
> m(1, 2);
- int,long
- long,int
+ It does not compile (reference to m is ambiguous)
- It prints both
? Both methods apply by widening one argument, and neither is more specific. The compiler reports an ambiguous call. Overload resolution uses the declared (compile-time) types. Overriding uses the object's run-time type.
```
<details>
<summary>Show all snippets with answers (section 5)</summary>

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
</details>

## 6. equals and hashCode in collections
```quiz
Q: What does `contains` return?
> class P { int id; P(int id) { this.id = id; }
>   public boolean equals(Object o) { return o instanceof P p && p.id == id; } }
> Set<P> set = new HashSet<>();
> set.add(new P(1));
> System.out.println(set.contains(new P(1)));
- Always true
+ Almost always false
- It throws an exception
- It does not compile
? `equals` is overridden but `hashCode` is not, so the two equal objects normally have different identity hash codes and land in different buckets. `HashSet` never calls `equals` on them. (The pattern `o instanceof P p` needs Java 16 or later.) Always override `equals` and `hashCode` together.

Q: What happens when this loop runs?
> List<String> names = new ArrayList<>(List.of("a", "b", "c"));
> for (String n : names) if (n.equals("b")) names.remove(n);
- ConcurrentModificationException
+ No exception, the loop ends early and the list is [a, c]
- No exception and the loop visits "c"
- IllegalStateException
? After removing the second-last element, `size()` is 2 and the iterator's cursor is also 2, so `hasNext()` returns false and `next()` (which checks for modification) is never called. Removing "a" instead would throw `ConcurrentModificationException`. Do not rely on this. Use `Iterator.remove()` or `removeIf`.

Q: Which of these does NOT throw an exception?
- `new ConcurrentHashMap<String,Integer>().put(null, 1)`
- `new TreeMap<String,Integer>().put(null, 1)` (natural ordering)
- `new Hashtable<String,Integer>().put(null, 1)`
+ `new HashMap<String,Integer>().put(null, 1)`
? `HashMap` allows one null key and null values. `ConcurrentHashMap` and `Hashtable` reject null keys and values with `NullPointerException`. `TreeMap` with natural ordering throws a `NullPointerException` because it has to compare the key.

Q: What happens on the last line?
> List<Integer> a = Arrays.asList(1, 2, 3);
> a.set(0, 9);
> a.add(4);
- Both lines work
- `set` fails, `add` works
+ `set` works, `add` throws UnsupportedOperationException
- Both throw
? `Arrays.asList` is a fixed-size list backed by the array. You can replace elements but not change the size. `List.of(...)` is fully immutable, so even `set` throws.
```
<details>
<summary>Show all snippets with answers (section 6)</summary>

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
</details>

## 7. Generics and arrays
```quiz
Q: What happens here?
> Object[] arr = new String[1];
> arr[0] = 1;
- It does not compile
+ It compiles and throws an ArrayStoreException at run time
- It compiles and stores the Integer
- It throws a ClassCastException
? Arrays are covariant, so a `String[]` can be assigned to `Object[]`. The array remembers its real element type and checks every store at run time. Generics are invariant and checked at compile time instead.

Q: What does this print?
> List<String> l1 = new ArrayList<>();
> List<Integer> l2 = new ArrayList<>();
> System.out.println(l1.getClass() == l2.getClass());
+ true
- false
- It does not compile
- It depends on the JVM
? Type erasure: generic type arguments exist only at compile time. At run time both are `ArrayList`.

Q: What happens here?
> List<Object> lo = new ArrayList<String>();
- It compiles
+ It does not compile, because generics are invariant
- It compiles with an unchecked warning
- It throws a ClassCastException
? `List<String>` is not a subtype of `List<Object>`. If it were, you could add an `Integer` through the `List<Object>` view. Use `List<? extends Object>` for a read-only view. Remember PECS: Producer Extends, Consumer Super.

Q: Which line fails to compile?
> List<? extends Number> ln = new ArrayList<Integer>();
> Number n = ln.get(0);     // line A
> ln.add(1);                // line B
- Line A
+ Line B
- Both
- Neither
? With `? extends Number` the list is a producer. You can read elements as `Number`, but the compiler cannot know the exact element type, so it rejects every add (except `null`).
```
<details>
<summary>Show all snippets with answers (section 7)</summary>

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
</details>

## 8. Streams and lambdas
```quiz
Q: What happens on the second `forEach`?
> Stream<Integer> s = Stream.of(1, 2, 3);
> s.forEach(System.out::println);
> s.forEach(System.out::println);
- It prints 1 2 3 again
- It prints nothing
+ It throws an IllegalStateException (stream has already been operated upon or closed)
- It does not compile
? A stream can be consumed once. Create a new stream, or keep the data in a collection and stream it again.

Q: What does this print?
> Stream.of(1, 2, 3).peek(x -> System.out.println("peek " + x));
- peek 1, peek 2, peek 3
- Only peek 1
+ Nothing
- It does not compile
? Intermediate operations are lazy. With no terminal operation (`forEach`, `collect`, `count` and so on) the pipeline never runs.

Q: What happens here?
> int count = 0;
> list.forEach(x -> count++);
- `count` ends up equal to the list size
+ It does not compile, because captured local variables must be effectively final
- It compiles but count stays 0
- It throws at run time
? A lambda can read local variables only if they are final or effectively final. Use an `AtomicInteger`, a stream `count()`, or a plain loop.

Q: What does `expensive()` do here?
> String v = Optional.ofNullable(x).orElse(expensive());
- It runs only when `x` is null
+ It runs every time, because the argument is evaluated before the call
- It never runs
- It runs only when `x` is not null
? Method arguments are always evaluated. Use `orElseGet(() -> expensive())` to run it lazily. Also, `Optional.of(null)` throws a `NullPointerException`. Use `ofNullable`.

Q: What does this do when the stream has duplicate keys?
> Stream.of("a", "bb", "cc").collect(Collectors.toMap(String::length, s -> s));
- Keeps the first value
- Keeps the last value
+ Throws an IllegalStateException (Duplicate key)
- Returns a map of lists
? `toMap` with no merge function fails on duplicate keys. Pass a merge function as the third argument, or use `groupingBy` to collect lists.
```
<details>
<summary>Show all snippets with answers (section 8)</summary>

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
</details>

## 9. Concurrency
```quiz
Q: What does this print?
> Thread t = new Thread(() -> System.out.println(Thread.currentThread().getName()));
> t.run();
- Thread-0
+ main
- Nothing
- It throws an IllegalThreadStateException
? `run()` is an ordinary method call, so it executes on the calling thread. Only `start()` creates a new thread of execution.

Q: What happens on the second `start()`?
> Thread t = new Thread(() -> {});
> t.start();
> t.start();
- It runs the task again
- It is ignored
+ It throws an IllegalThreadStateException
- It creates a second thread
? A `Thread` object can be started only once. Create a new `Thread` (or submit the task to an executor) to run it again.

Q: What do you see on the console?
> ExecutorService ex = Executors.newFixedThreadPool(2);
> ex.submit(() -> { throw new RuntimeException("lost"); });
> ex.shutdown();
- A stack trace for the RuntimeException
+ Nothing, the exception is stored in the returned Future
- The JVM exits with an error
- A compile error
? `submit` wraps the task in a `FutureTask` and stores any exception. You see it only when you call `future.get()` (as an `ExecutionException`). `execute` runs the task directly, and an uncaught exception goes to the thread's handler. Forgetting `shutdown()` keeps the JVM alive because the pool threads are non-daemon.

Q: Do these two methods exclude each other?
> synchronized void a() { }
> static synchronized void b() { }
- Yes, they use the same lock
+ No, `a()` locks `this` and `b()` locks the Class object
- Yes, but only on the same thread
- No, because `static` methods cannot be synchronized
? An instance `synchronized` method locks the instance. A `static synchronized` method locks the `Class` object. Two threads can be inside `a()` and `b()` at the same time.
```
<details>
<summary>Show all snippets with answers (section 9)</summary>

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
</details>

## 10. Misc
```quiz
Q: What does this print?
> System.out.println("abc".substring(3).isEmpty());
+ true
- false
- It throws a StringIndexOutOfBoundsException
- It does not compile
? `substring(beginIndex)` allows `beginIndex == length()` and returns an empty string. `"abc".substring(4)` throws `StringIndexOutOfBoundsException`.

Q: What does this print?
> int[] a = {1, 2, 3};
> int[] b = a.clone();
> System.out.println(a.equals(b) + " " + Arrays.equals(a, b));
- true true
+ false true
- true false
- false false
? Arrays do not override `equals`, so `a.equals(b)` compares references. `clone()` made a new array, so the answer is false. `Arrays.equals` compares the contents. For arrays of objects, `clone()` is shallow: the elements are shared.

Q: What is `c`?
> char c = 65;
- It does not compile
+ 'A'
- '65'
- It compiles but throws at run time
? A compile-time constant `int` that fits the range of `char` can be assigned without a cast. `System.out.println(c)` prints `A`.

Q: Why is this singleton not safe?
> class Singleton {
>     private static Singleton i;
>     static Singleton get() { if (i == null) i = new Singleton(); return i; }
> }
- `static` fields cannot hold objects
+ Two threads can both see `i == null` and create two instances
- `get()` must be `synchronized` on the class loader
- It is safe, because the JVM runs `get()` once
? This is a check-then-act race. Fix it with an enum singleton, the holder class idiom, or double-checked locking with a `volatile` field.
```
<details>
<summary>Show all snippets with answers (section 10)</summary>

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
</details>

## How to practise
1. Run each snippet in your IDE, then **change one thing** and predict the new output.
2. Explain each answer in one sentence using the rule (constant pool, cache, erasure, covariance, and so on).
3. Write five new tricky snippets of your own from bugs you have seen.
