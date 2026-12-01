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
1. Nth highest salary, 2. duplicates, 3. employees with no department, 4. top N per group, 5. running total, 6. consecutive days login (use `date - ROW_NUMBER()` grouping trick), 7. pivot rows to columns with `CASE WHEN`, 8. second order per customer, 9. median, 10. hierarchy with recursive CTE.

Online practice: LeetCode Database section (SQL 50), HackerRank SQL, StrataScratch.
