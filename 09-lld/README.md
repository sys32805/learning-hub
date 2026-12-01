# Low-level design (LLD)

**Level:** SDE-2 / SDE-3
**Related:** [OOPs home](03-dsa-and-interview/oops/README.md) | [SOLID](03-dsa-and-interview/oops/solid.md) | [Design patterns](03-dsa-and-interview/oops/design-patterns.md) | [System design](08-system-design/README.md)

An LLD round is 45 to 60 minutes. You get a problem such as "design a parking lot" and write classes, interfaces and the core logic in Java. It tests object modelling, patterns, extensibility and thread safety. It is not about scale or databases. That is system design.

---

## Approach (use it every time)
1. **Clarify requirements (5 min).** Who are the actors, what operations, what is out of scope? Write 4 to 6 bullet requirements.
2. **Identify entities (5 min).** Underline nouns. They become classes, enums or interfaces.
3. **Define behaviour (5 min).** Verbs become methods. Decide which class owns which behaviour.
4. **Sketch relationships.** is-a (inheritance), has-a (composition), uses (dependency). Prefer composition.
5. **Pick patterns only when they fit.** Strategy for interchangeable algorithms, Factory for creation, Observer for notifications, State for lifecycle, Singleton sparingly.
6. **Code the core flow.** Interfaces first, then the main service class, then a small `main` that demonstrates it.
7. **Discuss extension and concurrency.** "If we add a new vehicle type, only X changes." "This method needs a lock because ..."

## Checklist interviewers look for
- Single responsibility per class. No god class.
- Open for extension: new type means a new class, not an `if/else` edit.
- Depends on interfaces. Constructor injection.
- Enums for fixed sets. Value objects immutable.
- Meaningful exceptions. Validation at the boundary.
- Thread safety where state is shared.
- Clean naming. Small methods.

## Cases
| # | Case | Main ideas | Page |
|---|------|-----------|------|
| 1 | LRU cache | HashMap + doubly linked list, O(1), thread safety | [LRU cache](09-lld/lru-cache.md) |
| 2 | Parking lot | Strategy (pricing, slot choice), Factory, enums | [Parking lot](09-lld/parking-lot.md) |
| 3 | Rate limiter | Strategy per algorithm, token bucket in code | [Rate limiter](09-lld/rate-limiter.md) |
| 4 | Movie seat booking | Concurrency, seat locking, state | [Movie seat booking](09-lld/movie-seat-booking.md) |
| 5 | Splitwise | Graph of balances, strategy for splits | [Splitwise](09-lld/splitwise.md) |
| 6 | Elevator | State machine, scheduling strategy | [Elevator](09-lld/elevator.md) |
| 7 | Vending machine | State pattern, integer money | [Vending machine](09-lld/vending-machine.md) |
| 8 | Logging framework | Appenders, formatters, async queue | [Logger framework](09-lld/logger-framework.md) |
| 9 | Notification service | Strategy, Decorator (retry), async | [Notification service](09-lld/notification-service.md) |

## Also practise (same approach)
Vending machine (State), Logger framework (Chain of Responsibility, Singleton), Notification service (Observer, Strategy), Tic-tac-toe or chess (board model), Library management, ATM (State), Hotel booking, Food delivery order flow.

## Patterns cheat sheet
| Need | Pattern |
|------|---------|
| Swap algorithms at run time | Strategy |
| Object behaviour changes with state | State |
| Notify many listeners | Observer |
| Create without naming concrete class | Factory / Abstract Factory |
| Many optional constructor params | Builder |
| Add behaviour without subclassing | Decorator |
| Pass request along handlers | Chain of Responsibility |
| One shared instance | Singleton (enum) |
| Wrap incompatible API | Adapter |
| Undo / queue commands | Command |
