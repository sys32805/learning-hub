# Spring bean resolver: "Own → Stereotype, Else → Bean"

Use this page when you ask yourself: *which annotation do I put on this class?* It is one decision with two branches, and you can run it in 30 seconds.

> **If you remember one line:** *Own the class? Stereotype it. Don't own it? `@Bean` it.*

## 1. The decision tree

```text
╔══════════════════════════════════════════════════════════════════════════╗
║         SPRING BEAN RESOLVER  ·  "OWN → STEREOTYPE, ELSE → BEAN"         ║
╚══════════════════════════════════════════════════════════════════════════╝

                    ┌──────────────────────────────┐
                    │   I need a Spring Bean       │
                    └──────────────┬───────────────┘
                                   │
                    ┌──────────────▼───────────────┐
                    │  Q1 · Do I OWN the class?    │
                    └───────┬──────────────┬───────┘
                       YES  │              │  NO
                            │              │
              ┌─────────────▼────┐   ┌─────▼──────────────────┐
              │ Q2 · What layer? │   │  ★ @Bean ★             │
              └──┬────┬────┬─────┘   │  on a method inside    │
                 │    │    │         │  @Configuration        │
     ┌───────────┘    │    └────┐    │  → YOU new() it        │
     │                │         │    │  → Spring keeps it     │
     ▼                ▼         ▼    └────────────────────────┘
 Business?        Data/DB?    Web?            ▲
     │                │         │             │
     ▼                ▼         ▼             │  also use @Bean when:
 @Service       @Repository  @Controller      │   • from a jar/lib
     │                │         │             │   • needs setup code
     └────────────────┼─────────┘             │   • fluent builder chain
                      │                       │
              None of them? ──────────────────┘
                      │
                      ▼
                  @Component
                      │
                      ▼
        ┌─────────────────────────────────────┐
        │  @Service / @Repository /           │
        │  @Controller / @Component           │
        │  → ALL are @Component underneath    │
        │  → auto-scanned, Spring creates     │
        └─────────────────────────────────────┘
```

Same tree as a diagram you can read on a phone:

```mermaid
flowchart TD
  A[I need a Spring bean] --> B{Do I OWN the class?}
  B -- No: jar, library, third party --> C["@Bean method inside @Configuration<br/>YOU call new, Spring keeps it"]
  B -- Yes --> D{Which layer?}
  D -- Business logic --> E["@Service"]
  D -- Data or DB access --> F["@Repository"]
  D -- Web or HTTP --> G["@Controller / @RestController"]
  D -- None of these --> H["@Component"]
  B -- Yes, but needs setup code or a builder --> C
```

## 2. The 30-second loop

```text
╔══════════════════════════════════════════════════════════════════════════╗
║  THE 30-SECOND LOOP  (flattened, never get lost)                         ║
╠══════════════════════════════════════════════════════════════════════════╣
║   1 · Own the class?      NO  ──▶  @Bean                                 ║
║   2 · Business logic?     YES ──▶  @Service                              ║
║   3 · Data / DB access?   YES ──▶  @Repository                           ║
║   4 · Web endpoint?       YES ──▶  @Controller                           ║
║   5 · Needs setup code?   YES ──▶  @Bean                                 ║
║   6 · From a jar / lib?   YES ──▶  @Bean                                 ║
║   7 · Otherwise               ──▶  @Component                            ║
╚══════════════════════════════════════════════════════════════════════════╝
```

## 3. The layer cake ("SRC")

```text
╔══════════════════════════════════════════════════════════════════════════╗
║  THE LAYER CAKE  ·  "SRC"                                                ║
╠══════════════════════════════════════════════════════════════════════════╣
║                                                                          ║
║                    ┌───────────────────────┐                             ║
║                    │ @Component (generic)  │  ← catch-all                ║
║                    └───────────┬───────────┘                             ║
║              ┌─────────────────┼─────────────────┐                       ║
║        ┌─────▼─────┐    ┌──────▼──────┐   ┌──────▼──────┐                ║
║        │  @Service │    │ @Repository │   │ @Controller │                ║
║        │  Business │    │   Data/DB   │   │  Web/HTTP   │                ║
║        └───────────┘    └─────────────┘   └─────────────┘                ║
║                                                                          ║
║        S · R · C  =  all sit ON TOP of @Component                        ║
╚══════════════════════════════════════════════════════════════════════════╝
```

## 4. The six rules

```text
╔══════════════════════════════════════════════════════════════════════════╗
║  KEY RULES (the only 6 that matter)                                      ║
╠══════════════════════════════════════════════════════════════════════════╣
║   ① OWNERSHIP    Own it → annotate.  Don't own it → @Bean.               ║
║   ② SRC LAYERS   Service=Business  Repository=Data  Controller=Web       ║
║   ③ SETUP TEST   Need config/builder BEFORE use? → @Bean.                ║
║   ④ JAR TEST     Import from a jar? → @Bean.                             ║
║   ⑤ ANNOTATION   On a CLASS  → Spring creates it.                        ║
║                  On a METHOD → YOU create it, Spring keeps it.           ║
║   ⑥ CAVEAT       "@Component when you can, @Bean when you must."         ║
╚══════════════════════════════════════════════════════════════════════════╝
```

## 5. Quick-fire examples

| Class | What it is | Annotation |
|-------|-----------|-----------|
| `OrderService` | my code, business logic | `@Service` |
| `UserRepository` | my code, database access | `@Repository` |
| `OrderController` | my code, web endpoint | `@Controller` (or `@RestController`) |
| `EmailValidator` | my code, generic helper | `@Component` |
| `ObjectMapper` | Jackson jar | `@Bean` |
| `DataSource` | needs configuration | `@Bean` |
| `RestTemplate` | needs configuration | `@Bean` |
| `PasswordEncoder` | fluent setup | `@Bean` |

## 6. The master mnemonic: O.S.B.

```text
╔══════════════════════════════════════════════════════════════════════════╗
║  THE MASTER MNEMONIC  ·  O.S.B.                                          ║
╠══════════════════════════════════════════════════════════════════════════╣
║        O = OWN the class?                                                ║
║            ├─ YES → S = STEREOTYPE it  (@Service / @Repository /         ║
║            │                              @Controller / @Component)      ║
║            └─ NO  → B = BEAN it  (@Bean in @Configuration)               ║
║                                                                          ║
║              "Own → Stereotype,  Else → Bean."                           ║
╚══════════════════════════════════════════════════════════════════════════╝
```

---

## 7. See the logic in code

### A. Why you cannot "just annotate" a class you don't own

**Without it:** you want Spring to manage Jackson's `ObjectMapper` with your date rules.

```java
// You cannot edit this class. It lives inside the Jackson jar.
// @Component                      <-- impossible: there is no source to put it on
public class ObjectMapper { ... }
```

**What goes wrong:** the only alternative is `new ObjectMapper()` scattered through your code. Each place gets its own copy with its own settings. One service writes dates as `2025-01-31`, another as `1738281600000`, and the API output changes depending on which class built the mapper.

**With it:**

```java
@Configuration
class JsonConfig {
    @Bean
    ObjectMapper objectMapper() {
        return new ObjectMapper()
            .registerModule(new JavaTimeModule())
            .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
    }
}
// Every class that injects ObjectMapper now gets this one configured instance.
```

**Trade-off:** you now own the setup. In Spring Boot, a user-defined `ObjectMapper` bean makes Boot's auto-configured one back off, so you lose Boot's defaults and modules unless you add them yourself. Often `Jackson2ObjectMapperBuilderCustomizer` or `spring.jackson.*` properties are the safer choice. Reach for your own bean only when properties are not enough.

### B. Why a class you own can still need `@Bean`

**Without it:** `PaymentGateway` is your own class, so you put `@Component` on it.

```java
@Component
public class PaymentGateway {
    public PaymentGateway(String apiKey, Duration timeout) { ... } // Spring cannot supply a String key
}
```

**What goes wrong:** the application fails at startup with `NoSuchBeanDefinitionException` for the `String` and `Duration` parameters. A stereotype lets Spring *construct* the class, so everything the constructor needs must already be a bean.

**With it:**

```java
@Configuration
class PaymentConfig {
    @Bean
    PaymentGateway paymentGateway(@Value("${pay.key}") String key) {
        return new PaymentGateway(key, Duration.ofSeconds(5));
    }
}
```

**Trade-off:** you can also create two instances of the same type this way (`primaryGateway`, `backupGateway`), which a stereotype cannot do. The cost is that construction logic now lives away from the class. Use `@ConfigurationProperties` when the inputs are many.

### C. What the three layer annotations actually add

**Without knowing this:** you think `@Service`, `@Repository` and `@Controller` are three names for the same thing.

**What goes wrong in practice:** the first two behave the same for scanning. `@Repository` also turns database-specific exceptions (for example a vendor SQL error) into Spring's `DataAccessException` hierarchy, through an exception translation post-processor. If you put `@Component` on a DAO instead, those translated exceptions are not applied.

**With it:**

```java
@Repository
class JdbcOrderDao { ... }      // exceptions translated, layer is obvious
@Service
class OrderService { ... }      // no extra behaviour today, but it tells the reader and tools the layer
```

**Trade-off:** `@Service` adds no runtime behaviour. Its value is naming and, for example, targeting layers in AOP pointcuts. That is also why a layer-correct annotation is better than `@Component` everywhere.

### D. `@Bean` in `@Configuration` vs in a plain `@Component`

```java
@Configuration            // "full" mode: the class is proxied
class AppConfig {
    @Bean A a() { return new A(b()); }   // b() returns the SAME singleton bean
    @Bean B b() { return new B(); }
}
```

**What goes wrong with a plain `@Component` holder:** `@Bean` methods still work, but in "lite" mode a call to `b()` from another `@Bean` method is an ordinary Java call. It creates a *second* `B`, so your "singleton" now has two instances. Prefer `@Configuration`, or pass the dependency as a method parameter (`A a(B b)`), which works in both modes.

---

## 8. Interviewer follow-ups

<details>
<summary>"Why did Spring need <code>@Bean</code> at all, if <code>@Component</code> exists?"</summary>

A stereotype annotation goes on a class you can edit. Classes from libraries cannot be edited. `@Bean` also lets you run code before the object is handed to the container (builders, conditional logic, several instances of one type). Rule of thumb: *`@Component` when you can, `@Bean` when you must.*
</details>

<details>
<summary>"What is the difference between <code>@Controller</code> and <code>@RestController</code>?"</summary>

`@RestController` is `@Controller` plus `@ResponseBody`, so return values are written to the HTTP body (usually as JSON) instead of being treated as view names. Use `@Controller` for server-rendered pages (Thymeleaf), `@RestController` for APIs.
</details>

<details>
<summary>"Two beans of the same type exist. What happens on injection?"</summary>

Spring fails at startup with `NoUniqueBeanDefinitionException`. Fix with `@Primary` on the default one, `@Qualifier("name")` at the injection point, or inject a `Map<String, Type>` / `List<Type>` to get all of them. This usually happens after you use `@Bean` to create a second instance.
</details>

<details>
<summary>"Is <code>@Configuration</code> a stereotype?"</summary>

Yes. It is meta-annotated with `@Component`, so component scanning finds it. It is the class that holds your `@Bean` methods.
</details>

## 9. Self-test

```quiz
Q: You need Spring to manage a `HttpClient` class from a third-party jar. What do you do?
- Put `@Component` on the library class
- Subclass it and add `@Service`
+ Write a `@Bean` method in a `@Configuration` class that returns a configured instance
- Create it with `new` in every class that needs it
? You cannot annotate code you don't own. A `@Bean` method gives you one shared, configured instance that Spring injects everywhere.

Q: Which statement about `@Service`, `@Repository` and `@Controller` is correct?
- They are unrelated annotations
+ All three are meta-annotated with `@Component`, so they are picked up by component scanning
- Only `@Component` is scanned
- `@Service` adds transaction handling automatically
? They sit on top of `@Component`. `@Service` adds no behaviour, `@Repository` adds exception translation, `@Controller` marks web handlers. Transactions need `@Transactional`.

Q: `A` and `B` are `@Bean` methods in a class annotated with `@Component` (not `@Configuration`). `a()` calls `b()` directly. What is the risk?
- A compile error
+ `b()` runs as a normal Java call, so a second `B` instance is created and the singleton rule is broken
- Spring ignores the `@Bean` methods
- `B` becomes prototype scope on its own
? `@Configuration` classes are proxied so inter-bean calls return the existing singleton. Use `@Configuration`, or take `B` as a method parameter.

Q: A class you own has a constructor that needs a `String apiKey` read from a property. Which is the cleanest fit?
- `@Component` on the class, Spring will guess the string
- `@Repository` because it talks to an outside system
+ A `@Bean` method (or `@ConfigurationProperties`) that supplies the key and builds the object
- Make the constructor private
? A stereotype lets Spring construct the class, and Spring cannot invent a bare `String`. A `@Bean` method lets you pass the value in yourself.
```

Go deeper: [Annotations](05-spring-boot/interview/annotations.md), [IoC / DI / Beans](05-spring-boot/interview/ioc-di.md), [WHY answers](05-spring-boot/interview/why-answers.md), [Spring Boot production scenarios](13-senior-lab/spring-boot-scenarios.md).
