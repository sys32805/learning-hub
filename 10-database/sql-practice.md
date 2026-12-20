# SQL practice (MySQL / PostgreSQL)

**Home:** [Databases](10-database/README.md)

Sample tables used below:
```sql
employee(id, name, salary, dept_id, manager_id, joined_on)
department(id, name)
orders(id, customer_id, amount, status, created_at)
customer(id, name, city)
```

## 1. Joins
```sql
-- INNER: only matching rows
SELECT e.name, d.name FROM employee e JOIN department d ON d.id = e.dept_id;

-- LEFT: all employees, even with no department
SELECT e.name, d.name FROM employee e LEFT JOIN department d ON d.id = e.dept_id;

-- Customers with no orders (anti-join)
SELECT c.* FROM customer c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;
-- same with NOT EXISTS (safe with NULLs, usually preferred over NOT IN)
SELECT c.* FROM customer c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

-- Self join: employee and manager
SELECT e.name AS employee, m.name AS manager
FROM employee e LEFT JOIN employee m ON m.id = e.manager_id;
```
`NOT IN` returns no rows if the subquery contains a NULL. Use `NOT EXISTS`.

## 2. Classic interview queries
```sql
-- 2nd highest salary (works for Nth by changing OFFSET)
SELECT DISTINCT salary FROM employee ORDER BY salary DESC LIMIT 1 OFFSET 1;
-- returns NULL if absent:
SELECT (SELECT DISTINCT salary FROM employee ORDER BY salary DESC LIMIT 1 OFFSET 1) AS second_highest;

-- Nth highest with DENSE_RANK (handles ties)
SELECT salary FROM (
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk FROM employee
) t WHERE rnk = 2 GROUP BY salary;

-- Duplicate emails
SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1;

-- Delete duplicates keeping the lowest id (MySQL)
DELETE u1 FROM users u1 JOIN users u2 ON u1.email = u2.email AND u1.id > u2.id;

-- Highest salary per department
SELECT d.name, e.name, e.salary
FROM employee e JOIN department d ON d.id = e.dept_id
WHERE e.salary = (SELECT MAX(salary) FROM employee WHERE dept_id = e.dept_id);

-- Employees earning more than their manager
SELECT e.name FROM employee e JOIN employee m ON m.id = e.manager_id WHERE e.salary > m.salary;

-- Departments with more than 5 employees
SELECT dept_id, COUNT(*) FROM employee GROUP BY dept_id HAVING COUNT(*) > 5;

-- Customers who ordered in each of the last 3 months (conditional aggregation)
SELECT customer_id
FROM orders
WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 3 MONTH)
GROUP BY customer_id
HAVING COUNT(DISTINCT DATE_FORMAT(created_at, '%Y-%m')) = 3;
```

## 3. Window functions
```sql
-- Top 3 salaries per department
SELECT * FROM (
  SELECT e.*, ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rn
  FROM employee e
) t WHERE rn <= 3;

-- Running total
SELECT created_at, amount, SUM(amount) OVER (ORDER BY created_at) AS running_total FROM orders;

-- Previous row value and change
SELECT created_at, amount,
       LAG(amount) OVER (ORDER BY created_at) AS prev_amount,
       amount - LAG(amount) OVER (ORDER BY created_at) AS diff
FROM orders;

-- Percent of department total
SELECT name, salary, salary * 100.0 / SUM(salary) OVER (PARTITION BY dept_id) AS pct FROM employee;
```
| Function | Ties behaviour |
|----------|----------------|
| `ROW_NUMBER` | 1,2,3,4 unique |
| `RANK` | 1,2,2,4 gaps |
| `DENSE_RANK` | 1,2,2,3 no gaps |

## 4. CTEs and recursion
```sql
WITH monthly AS (
  SELECT customer_id, DATE_FORMAT(created_at,'%Y-%m') ym, SUM(amount) total
  FROM orders GROUP BY customer_id, ym
)
SELECT * FROM monthly WHERE total > 10000;

-- All reports under a manager (hierarchy)
WITH RECURSIVE tree AS (
  SELECT id, name, manager_id FROM employee WHERE id = 1
  UNION ALL
  SELECT e.id, e.name, e.manager_id FROM employee e JOIN tree t ON e.manager_id = t.id
)
SELECT * FROM tree;
```

## 5. Things that trip people
- `COUNT(*)` counts rows, `COUNT(col)` skips NULLs.
- `NULL = NULL` is not true. Use `IS NULL`.
- Columns in `SELECT` that are not aggregated must be in `GROUP BY`.
- Order of execution: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. So you can't use a select alias in `WHERE`.
- `LIMIT/OFFSET` pagination gets slow for big offsets. Use keyset: `WHERE id > :last ORDER BY id LIMIT 20`.
- Implicit conversions on indexed columns (`WHERE varchar_col = 123`) disable the index.
- Functions on a column in `WHERE` (`WHERE YEAR(created_at) = 2025`) disable the index. Use a range: `created_at >= '2025-01-01' AND created_at < '2026-01-01'`.

## 6. Practice list (write each without looking)
Write each query on paper first, then open the answer. Queries 1 to 5 and 10 are worked above, and the answer points to the section. Queries 6 to 9 are written out below. These were written for MySQL 8.0 or later and PostgreSQL 12 or later (window functions and CTEs need MySQL 8.0). Verification: the portable queries in sections 1 to 4 and the answers to practice queries 1 to 9 were run on SQLite 3.50.4 (through Python) with small sample tables, and the results matched the stated behaviour. Only SQLite was available, so MySQL and PostgreSQL were not run. Not run on any engine: the MySQL-only statements (`DELETE u1 FROM ... JOIN`, `DATE_SUB`, `DATE_FORMAT`, `CURDATE`) and the PostgreSQL `::int` and `PERCENTILE_CONT` forms. For query 6 the same date-minus-row-number idea was run with SQLite's `date(login_date, '-n day')`. Run the rest on your own sample data before an interview.

**1. Nth highest salary.**
<details>
<summary>Show answer</summary>

See section 2: `SELECT DISTINCT salary ... ORDER BY salary DESC LIMIT 1 OFFSET N-1`, or `DENSE_RANK()` when ties must count as one rank.
</details>

**2. Find duplicate emails.**
<details>
<summary>Show answer</summary>

See section 2: `GROUP BY email HAVING COUNT(*) > 1`.
</details>

**3. Employees with no department.**
<details>
<summary>Show answer</summary>

```sql
SELECT e.* FROM employee e LEFT JOIN department d ON d.id = e.dept_id WHERE d.id IS NULL;
-- or, safe with NULLs and often clearer:
SELECT e.* FROM employee e WHERE NOT EXISTS (SELECT 1 FROM department d WHERE d.id = e.dept_id);
```
This also returns employees whose `dept_id` is NULL, because the left join finds no match for them.
</details>

**4. Top N per group.**
<details>
<summary>Show answer</summary>

See section 3: `ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC)` in a subquery, then `WHERE rn <= N`. Use `DENSE_RANK` if tied salaries must all be kept.
</details>

**5. Running total.**
<details>
<summary>Show answer</summary>

See section 3: `SUM(amount) OVER (ORDER BY created_at)`. If two rows share the same `created_at`, the default frame (`RANGE`) gives both the same total. Add `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` or a unique tie-breaker column for a strict row-by-row total.
</details>

**6. Users who logged in on 3 or more consecutive days** (table `logins(user_id, login_date)`).
<details>
<summary>Show answer</summary>

Idea: for each user, number the distinct login dates 1, 2, 3, ... and subtract that number of days from the date. Dates in an unbroken run all give the same result, so group by it.

```sql
-- MySQL 8.0+
SELECT user_id, MIN(login_date) AS start_date, MAX(login_date) AS end_date, COUNT(*) AS days
FROM (
  SELECT user_id, login_date,
         DATE_SUB(login_date, INTERVAL ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) DAY) AS grp
  FROM (SELECT DISTINCT user_id, login_date FROM logins) d
) t
GROUP BY user_id, grp
HAVING COUNT(*) >= 3;
```
PostgreSQL: replace the `DATE_SUB(...)` expression with `login_date - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date))::int`. The inner `DISTINCT` matters: two logins on the same day would otherwise break the trick.
</details>

**7. Pivot rows to columns** (total per customer, one column per order status).
<details>
<summary>Show answer</summary>

```sql
SELECT customer_id,
       SUM(CASE WHEN status = 'PAID'     THEN amount ELSE 0 END) AS paid,
       SUM(CASE WHEN status = 'REFUNDED' THEN amount ELSE 0 END) AS refunded,
       SUM(CASE WHEN status = 'PENDING'  THEN amount ELSE 0 END) AS pending
FROM orders
GROUP BY customer_id;
```
The set of columns is fixed in the query. A dynamic pivot needs generated SQL.
</details>

**8. Second order of each customer.**
<details>
<summary>Show answer</summary>

```sql
SELECT * FROM (
  SELECT o.*, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at, id) AS rn
  FROM orders o
) t
WHERE rn = 2;
```
The `id` in the `ORDER BY` makes the result deterministic when two orders share a timestamp. Customers with only one order are not returned.
</details>

**9. Median salary.**
<details>
<summary>Show answer</summary>

```sql
SELECT AVG(salary) AS median
FROM (
  SELECT salary,
         ROW_NUMBER() OVER (ORDER BY salary) AS rn,
         COUNT(*) OVER () AS cnt
  FROM employee
) t
WHERE rn IN (FLOOR((cnt + 1) / 2.0), CEIL((cnt + 1) / 2.0));
```
With an odd count this picks the one middle row. With an even count it picks the two middle rows and averages them. In PostgreSQL you can also write `PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary)`. MySQL has no built-in median function.
</details>

**10. Hierarchy with a recursive CTE.**
<details>
<summary>Show answer</summary>

See section 4: `WITH RECURSIVE tree AS (anchor row UNION ALL rows joined to tree)`. Stop condition: the join returns no new rows. A cycle in the data would loop forever, so add a depth column and a limit in production.
</details>

Online practice: LeetCode Database section (SQL 50), HackerRank SQL, StrataScratch.
