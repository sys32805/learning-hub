# Indexes and query tuning

**Home:** [Databases](10-database/README.md) | **Related:** [Databases and scaling](08-system-design/databases-and-scaling.md)

## 1. How an index works
A B+ tree keeps keys sorted. Lookups, range scans and ordered reads take O(log n) instead of scanning the whole table (O(n)). Leaves are linked, so range scans walk sideways.

- **Clustered (InnoDB primary key):** leaf nodes hold the row itself.
- **Secondary index:** leaf nodes hold the key plus the primary key. A lookup then goes to the clustered index (a "bookmark lookup").
- **Covering index:** the index contains every column the query needs, so the table isn't touched. `EXPLAIN` shows `Using index`.
- Hash indexes: equality only. Full-text and spatial indexes exist for special cases.

## 2. Composite index and the leftmost prefix rule
Index on `(a, b, c)` can serve queries filtering on `a`, `a,b`, or `a,b,c`. It cannot serve `b` alone.
```sql
CREATE INDEX idx_orders_cust_status_date ON orders (customer_id, status, created_at);

-- uses the index fully
WHERE customer_id = 5 AND status = 'PAID' AND created_at >= '2026-01-01'
-- uses customer_id only, no usable status prefix
WHERE customer_id = 5 AND created_at >= '2026-01-01'
-- cannot use it
WHERE status = 'PAID'
```
Column order: equality columns first, then range column last, then columns for `ORDER BY`. A range condition stops later columns from being used for seeks.

## 3. When an index is not used
- Function or expression on the column: `WHERE DATE(created_at) = ...`, `WHERE LOWER(email) = ...`.
- Leading wildcard: `LIKE '%abc'`.
- Type mismatch: string column compared with a number.
- `OR` across different columns (may use index merge, often does not).
- Low selectivity (a boolean or status column with 2 values). The optimizer prefers a table scan.
- Stale statistics: run `ANALYZE TABLE`.

## 4. Read EXPLAIN
```sql
EXPLAIN SELECT * FROM orders WHERE customer_id = 5 AND status = 'PAID';
EXPLAIN ANALYZE ...      -- MySQL 8 / PostgreSQL: actual timings and rows
```
MySQL columns to check:
| Column | Good | Bad |
|--------|------|-----|
| `type` | `const`, `eq_ref`, `ref`, `range` | `ALL` (full scan), `index` (full index scan) |
| `key` | the intended index | `NULL` |
| `rows` | small | close to table size |
| `Extra` | `Using index` | `Using filesort`, `Using temporary` |

PostgreSQL: look for `Seq Scan` on big tables, `Index Only Scan`, and estimated vs actual rows (big gaps mean stale statistics).

## 5. Tuning checklist
1. Find the slow query: slow query log (`long_query_time`), `pg_stat_statements`, APM.
2. `EXPLAIN` it. Is it scanning too many rows?
3. Add or reorder an index that matches the filter, join and sort columns.
4. Select only needed columns (enables covering indexes). Avoid `SELECT *`.
5. Replace `OFFSET` pagination with keyset pagination.
6. Fix N+1 queries (see below). Batch with `IN (...)` or joins.
7. Avoid per-row work in a loop: use set-based SQL or batch inserts.
8. Large result sets: stream or paginate.
9. Cache read-heavy and rarely changing results ([Caching](08-system-design/caching.md)).
10. Re-measure. Check the write cost of the new index.

## 6. N+1 in Hibernate
```java
List<Order> orders = repo.findAll();                // 1 query
orders.forEach(o -> o.getItems().size());           // N more queries (lazy collection)
```
Fixes:
- `@EntityGraph(attributePaths = "items")` or `JOIN FETCH`: `select o from Order o join fetch o.items`.
- `@BatchSize(size = 50)` or `hibernate.default_batch_fetch_size`: loads lazies in batches with `IN`.
- DTO projections for read APIs.
- Beware `JOIN FETCH` on two collections (Cartesian product, `MultipleBagFetchException`) and with pagination (in-memory paging warning).
Detect: enable `spring.jpa.show-sql` or better `hibernate.generate_statistics`, or a datasource proxy that counts queries per request.

## 7. Connection pool (HikariCP)
- Pool size is small: roughly `cores * 2 + spindles`, often 10 to 20. A bigger pool does not make the DB faster.
- Symptoms of exhaustion: threads waiting on `getConnection`, timeouts. Causes: long transactions, slow queries, leaks, calling remote services inside a transaction.
- Set `connectionTimeout`, `maxLifetime` (less than the DB or proxy idle timeout), and `leakDetectionThreshold` in non-prod.

## 8. Schema design pointers
- Use the smallest sensible types. Use `BIGINT` ids, `DECIMAL` for money, `TIMESTAMP`/UTC for time.
- Foreign keys and indexes on them (MySQL creates the index for FK automatically, PostgreSQL does not).
- Partition very large time-series tables by range.
- Soft delete flags need to be part of the indexes you filter on.
- Schema changes in production: additive and backward compatible, use Flyway/Liquibase migrations, avoid long table locks (online DDL, `pt-online-schema-change`, `gh-ost`, or `CREATE INDEX CONCURRENTLY` in PostgreSQL).

## 9. Interview answers
**Q: A query on a 50 M row table takes 8 seconds. Steps?**
Get the plan with `EXPLAIN ANALYZE`. Check the filtered columns and index use, rows examined, filesort and temp tables. Add a composite index in the right order, make it covering if reasonable, rewrite non-sargable predicates, and re-run. Check lock waits and the pool if the DB itself is fast.

**Q: Why can adding an index slow the system?**
Each insert, update and delete must maintain it. More disk and buffer pool use. The optimizer may choose a worse plan.

**Q: What is a covering index?**
An index that includes all columns a query reads, so the engine never reads the table rows.
