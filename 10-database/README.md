# Databases and SQL

**Level:** SDE-2 / SDE-3
**Related:** [JPA / Hibernate](05-spring-boot/interview/jpa-hibernate.md) | [Databases and scaling](08-system-design/databases-and-scaling.md)

Almost every Java backend interview has SQL questions, and senior rounds add indexing, transactions and query tuning.

| Day | Topic | Page |
|-----|-------|------|
| 1 | Joins, group by, window functions, classic queries | [SQL practice](10-database/sql-practice.md) |
| 2 | Indexes, EXPLAIN, slow query tuning | [Indexes and query tuning](10-database/indexes-and-query-tuning.md) |
| 3 | ACID, isolation levels, locking, deadlocks | [Transactions and locking](10-database/transactions-and-locking.md) |
| 4 | Hibernate: N+1, lazy loading, batching | [JPA / Hibernate](05-spring-boot/interview/jpa-hibernate.md) |

## Quick Q&A
- **Clustered vs non-clustered index?** Clustered: table rows stored in index order (InnoDB primary key). Non-clustered: separate structure pointing to the row (or to the primary key in InnoDB).
- **Why not index every column?** Each index slows writes and uses disk and memory.
- **`WHERE` vs `HAVING`?** `WHERE` filters rows before grouping, `HAVING` filters groups after.
- **`DELETE` vs `TRUNCATE` vs `DROP`?** Row by row with rollback and triggers; fast reset of the table; removes the table.
- **`UNION` vs `UNION ALL`?** `UNION` removes duplicates (extra sort/hash). `UNION ALL` does not.
- **Primary key vs unique key?** One per table and no NULL (usually) vs many, may allow NULL.
- **Normalisation and when to denormalise?** Normalise to avoid anomalies. Denormalise for read performance, accepting duplicated data.
