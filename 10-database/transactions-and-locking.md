# Transactions and locking

**Home:** [Databases](10-database/README.md) | **Related:** [Distributed systems theory](08-system-design/distributed-systems-theory.md) | [Spring @Transactional](05-spring-boot/interview/transactional-and-internals.md)

## 1. ACID
| Letter | Meaning | How it is done |
|--------|---------|----------------|
| Atomicity | All or nothing | Undo log / rollback |
| Consistency | Constraints stay valid | Constraints, triggers, app rules |
| Isolation | Concurrent transactions don't see each other's partial work | Locks, MVCC |
| Durability | Committed data survives a crash | Write-ahead log (redo log), fsync |

## 2. Anomalies
- **Dirty read:** read data another transaction has not committed.
- **Non-repeatable read:** same row read twice gives different values (another transaction committed an update).
- **Phantom read:** same query twice returns a different set of rows (another transaction inserted or deleted).
- **Lost update:** two transactions read the same value, both write, one overwrite is lost.
- **Write skew:** two transactions read overlapping data and update different rows, breaking an invariant (two doctors both go off call).

## 3. Isolation levels
| Level | Dirty read | Non-repeatable | Phantom |
|-------|-----------|----------------|---------|
| READ UNCOMMITTED | Yes | Yes | Yes |
| READ COMMITTED | No | Yes | Yes |
| REPEATABLE READ | No | No | Yes (MySQL InnoDB prevents most with gap locks) |
| SERIALIZABLE | No | No | No |

Defaults: PostgreSQL `READ COMMITTED`. MySQL InnoDB `REPEATABLE READ`. Oracle `READ COMMITTED`.

**MVCC:** readers see a snapshot from older row versions, so reads don't block writes. PostgreSQL keeps old versions in the table (vacuum cleans them). InnoDB keeps them in the undo log.

## 4. Locking
- **Pessimistic:** lock first. `SELECT ... FOR UPDATE` locks the rows until commit. Use for high contention and short transactions.
- **Optimistic:** don't lock, detect conflict at write time with a version column.
```sql
UPDATE account SET balance = :new, version = version + 1
WHERE id = :id AND version = :seenVersion;     -- 0 rows updated = someone else changed it, retry
```
JPA: `@Version private long version;` throws `OptimisticLockException` on conflict. Retry a few times.
- `SELECT ... FOR UPDATE SKIP LOCKED` lets workers pick different rows from a queue table without waiting.
- `FOR UPDATE NOWAIT` fails immediately if locked.

## 5. Deadlocks in the database
Two transactions each hold a lock the other needs. The DB detects it and kills one (error 1213 in MySQL, 40P01 in PostgreSQL).
```text
T1: UPDATE account WHERE id=1;  then UPDATE account WHERE id=2;
T2: UPDATE account WHERE id=2;  then UPDATE account WHERE id=1;
```
Prevent: touch rows in a consistent order (sort ids), keep transactions short, index the columns you filter on (otherwise more rows get locked), and retry the victim.

## 6. Money transfer example
```java
@Transactional
public void transfer(long from, long to, BigDecimal amt) {
    // lock in id order to avoid deadlock
    Account a = repo.findByIdForUpdate(Math.min(from, to));
    Account b = repo.findByIdForUpdate(Math.max(from, to));
    Account src = a.getId() == from ? a : b;
    Account dst = a.getId() == from ? b : a;
    if (src.getBalance().compareTo(amt) < 0) throw new InsufficientFunds();
    src.debit(amt);
    dst.credit(amt);
}
// repo: @Lock(LockModeType.PESSIMISTIC_WRITE) @Query("select a from Account a where a.id = :id")
```

## 7. Idempotency and duplicates
- Unique constraint on a business key or request id: the database rejects the second insert.
- Upsert: `INSERT ... ON DUPLICATE KEY UPDATE` (MySQL), `ON CONFLICT DO UPDATE` (PostgreSQL).
- Idempotency key table for payment APIs: see [Order and payment](08-system-design/case-ecommerce-order-payment.md).

## 8. Interview answers
**Q: Repeatable read vs serializable?**
Repeatable read fixes non-repeatable reads with a snapshot. Serializable also prevents phantoms and write skew, at the cost of more locking or aborts.

**Q: How do you avoid lost updates?**
Optimistic version column, `SELECT FOR UPDATE`, an atomic update (`SET balance = balance - 100 WHERE balance >= 100`), or serializable isolation.

**Q: Optimistic or pessimistic?**
Optimistic when conflicts are rare and retry is cheap. Pessimistic when conflicts are frequent or retry is expensive.

**Q: Two microservices must update their own DBs atomically?**
No distributed ACID in practice. Use a saga with compensations plus the transactional outbox. See [Distributed systems theory](08-system-design/distributed-systems-theory.md).

**Q: Why keep transactions short?**
Long transactions hold locks and connections, increase deadlocks and bloat undo/MVCC history.
