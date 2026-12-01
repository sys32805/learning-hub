# Spring internals: bean lifecycle, AOP, @Transactional, auto-configuration

**Level:** SDE-2 / SDE-3
**Home:** [Spring interview](05-spring-boot/interview/README.md) | **Related:** [IoC / DI](05-spring-boot/interview/ioc-di.md) | [Transactions and locking](10-database/transactions-and-locking.md)

---

## 1. Bean lifecycle
```text
Instantiate (constructor)
 -> populate properties / inject dependencies
 -> *Aware callbacks (BeanNameAware, ApplicationContextAware)
 -> BeanPostProcessor.postProcessBeforeInitialization
 -> @PostConstruct, InitializingBean.afterPropertiesSet, init-method
 -> BeanPostProcessor.postProcessAfterInitialization   <- AOP proxies are created here
 -> bean ready
 -> on shutdown: @PreDestroy, DisposableBean.destroy, destroy-method
```
- Singleton scope (default) is one instance per container, not per JVM. Prototype creates a new one per lookup. Web scopes: request, session.
- Injecting a prototype into a singleton gives one instance for ever. Use `ObjectProvider<T>` or `@Lookup`.
- Singleton beans must be stateless or thread-safe.

## 2. Dependency injection details
- **Constructor injection** is preferred: immutable fields, easy tests, fails fast. A single constructor needs no `@Autowired`.
- **Circular dependency** A needs B and B needs A: constructor injection fails at startup (good, it exposes a design smell). Spring Boot 2.6+ disallows circular references by default. Fix by redesign: extract a third class, use events, or `@Lazy` as a last resort.
- `@Autowired` by type, then by name. Several candidates: `@Primary`, `@Qualifier("name")`, or inject `List<Interface>` / `Map<String, Interface>`.
- `@Component`, `@Service`, `@Repository` (adds exception translation), `@Controller` are stereotypes. `@Bean` in a `@Configuration` class for third-party objects.
- `@Configuration` classes are CGLIB-proxied so that calling one `@Bean` method from another returns the same singleton ("full mode"). `@Configuration(proxyBeanMethods = false)` skips this.

## 3. AOP and proxies
Spring AOP wraps beans in a **proxy** that runs advice (before, after, around) around method calls.
- JDK dynamic proxy: bean implements an interface.
- CGLIB proxy: subclass of the class (Spring Boot default `proxyTargetClass=true`). Class and methods can't be `final` or `private`.
- Used by `@Transactional`, `@Async`, `@Cacheable`, `@Retryable`, `@PreAuthorize`, `@Validated`.

```java
@Aspect @Component
public class TimingAspect {
    @Around("execution(* com.shop.service..*(..))")
    public Object time(ProceedingJoinPoint pjp) throws Throwable {
        long t = System.nanoTime();
        try { return pjp.proceed(); }
        finally { log.info("{} took {} ms", pjp.getSignature(), (System.nanoTime() - t) / 1_000_000); }
    }
}
```

**The self-invocation trap.** A call from one method to another **inside the same class** goes through `this`, not through the proxy, so the advice is skipped.
```java
@Service
class OrderService {
    public void place() { audit(); }              // direct call: @Transactional on audit() is IGNORED
    @Transactional(propagation = REQUIRES_NEW)
    public void audit() { ... }
}
```
Fixes: move the method to another bean, inject the bean into itself (`@Lazy`), use `TransactionTemplate`, or AspectJ weaving.

## 4. @Transactional in depth
How it works: the proxy gets a connection, calls `setAutoCommit(false)`, runs your method, then commits or rolls back. The connection is bound to the thread (`TransactionSynchronizationManager`) so all repositories in the call use the same one.

**Rollback rule:** rolls back on `RuntimeException` and `Error` by default. **Checked exceptions commit** unless you set `rollbackFor = Exception.class`.

**Propagation**
| Value | Behaviour |
|-------|-----------|
| `REQUIRED` (default) | Join the current transaction, or start one |
| `REQUIRES_NEW` | Suspend the current one, start a separate one (own commit/rollback) |
| `SUPPORTS` | Use one if present, otherwise run without |
| `NOT_SUPPORTED` | Run without, suspending any |
| `MANDATORY` | Must already have one, else exception |
| `NEVER` | Must not have one |
| `NESTED` | Savepoint inside the current transaction |

**Pitfalls (common interview questions)**
1. **Self-invocation** (above).
2. **`private` or `final` methods, or non-public methods** are not advised (proxy can't intercept). Use `public` methods on Spring beans.
3. **Checked exception does not roll back.** Use `rollbackFor`.
4. **Catching the exception inside** the method hides it from the proxy, so it commits. Rethrow, or call `TransactionAspectSupport.currentTransactionStatus().setRollbackOnly()`.
5. **Inner `REQUIRED` throws and outer catches:** the inner marks the shared transaction rollback-only. The outer commit then fails with `UnexpectedRollbackException`.
6. **Threads:** a new thread (`@Async`, parallel streams, `CompletableFuture`) has no transaction. The context is thread-bound.
7. **Long transactions with remote calls:** holds a DB connection while waiting for HTTP. Do the remote call outside.
8. **`@Transactional` on the controller or on both layers** blurs boundaries. Put it on the service layer.
9. **Lazy loading outside a transaction** causes `LazyInitializationException`. Fetch what you need inside the service, return DTOs. Avoid Open-Session-in-View (`spring.jpa.open-in-view=false`).
10. `readOnly = true` is a hint (Hibernate skips dirty checking, some drivers route to replicas). It does not stop writes by itself.

**Run something only after commit**
```java
@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
void onOrderPlaced(OrderPlaced e) { emailService.send(e); }
```
For reliable messaging use the **transactional outbox**: write the event to an outbox table in the same transaction, a poller or CDC publishes it to Kafka.

## 5. Spring Boot auto-configuration
1. `@SpringBootApplication` = `@Configuration` + `@EnableAutoConfiguration` + `@ComponentScan`.
2. `@EnableAutoConfiguration` imports classes listed in `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` (older: `spring.factories`).
3. Each auto-configuration class is guarded by conditions: `@ConditionalOnClass`, `@ConditionalOnMissingBean`, `@ConditionalOnProperty`.
4. Your own bean of the same type wins because of `@ConditionalOnMissingBean`.
5. See what applied: run with `--debug` or `/actuator/conditions`.

**Custom starter in short:** a library module with `@AutoConfiguration` class, `@ConfigurationProperties`, conditions, and the `.imports` file. Applications add the dependency and get the beans.

## 6. Configuration
- Order of precedence (high to low): command line args, env variables, `application-{profile}.yml`, `application.yml`, defaults.
- `@ConfigurationProperties(prefix = "app.mail")` binds a group of properties to a typed class (validated with `@Validated`). Better than many `@Value`.
- Profiles: `spring.profiles.active=prod`. Secrets via environment or a vault, never in the repo.

## 7. Startup and other questions
- **Request flow:** Tomcat thread, filters, `DispatcherServlet`, `HandlerMapping`, interceptors, controller, `HttpMessageConverter` (Jackson), response.
- **Filter vs Interceptor vs AOP:** servlet level (before Spring MVC) vs MVC level (around handlers) vs method level on any bean.
- **`@ControllerAdvice` + `@ExceptionHandler`** centralises error responses. Use `ProblemDetail` (RFC 7807) in Spring 6.
- **`@Async`:** needs `@EnableAsync`, uses a `TaskExecutor`. Configure your own pool, since the default can be unbounded.
- **`@Scheduled`:** single-threaded by default. In a cluster, each instance runs it. Use ShedLock or a leader mechanism.
- **Actuator:** `/health` (liveness, readiness), `/metrics`, `/prometheus`. Secure it.
- **Startup time:** lazy init, AOT / GraalVM native image, CDS, fewer auto-configs, virtual threads for I/O.

## 8. Interview answers
**Q: Why didn't my `@Transactional` roll back?**
Check for a checked exception, a swallowed exception, self-invocation, a non-public method, a method on a bean created with `new`, or work running on another thread.

**Q: JDK vs CGLIB proxy?**
Interface-based vs subclass-based. CGLIB cannot proxy `final` classes or methods.

**Q: What is `REQUIRES_NEW` used for?**
Work that must commit independently, such as audit logs or an outbox write that survives the main rollback. It takes a second DB connection, so beware pool exhaustion and deadlocks.

**Q: How does Spring Boot know what to configure?**
Classpath, existing beans and properties, evaluated by conditional auto-configuration classes.
