# LLD: Splitwise (expense sharing)

**Home:** [LLD](09-lld/README.md)

## Requirements
- Users add expenses paid by one user and shared by several.
- Split types: EQUAL, EXACT amounts, PERCENT.
- Show who owes whom, per user and overall.
- Optional: simplify debts.

## Entities
`User`, `Expense`, `Split` (user + amount), `SplitType` (enum), `ExpenseService`, `BalanceSheet`.

## Core idea
Keep a map `owes[debtor][creditor] = amount`. Each expense adds entries from every participant (except the payer) to the payer. Opposite entries cancel.

## Code
```java
public enum SplitType { EQUAL, EXACT, PERCENT }

public record Split(String userId, BigDecimal amount) {}

// Strategy: turn input into concrete amounts
public interface SplitStrategy {
    List<Split> split(BigDecimal total, List<String> users, List<BigDecimal> values);
}

public class EqualSplit implements SplitStrategy {
    public List<Split> split(BigDecimal total, List<String> users, List<BigDecimal> ignored) {
        int n = users.size();
        BigDecimal share = total.divide(BigDecimal.valueOf(n), 2, RoundingMode.DOWN);
        BigDecimal remainder = total.subtract(share.multiply(BigDecimal.valueOf(n)));   // cents left over
        List<Split> out = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            BigDecimal amt = (i == 0) ? share.add(remainder) : share;                   // first user absorbs rounding
            out.add(new Split(users.get(i), amt));
        }
        return out;
    }
}

public class ExactSplit implements SplitStrategy {
    public List<Split> split(BigDecimal total, List<String> users, List<BigDecimal> amounts) {
        BigDecimal sum = amounts.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        if (sum.compareTo(total) != 0) throw new IllegalArgumentException("Amounts must add up to total");
        List<Split> out = new ArrayList<>();
        for (int i = 0; i < users.size(); i++) out.add(new Split(users.get(i), amounts.get(i)));
        return out;
    }
}

public class PercentSplit implements SplitStrategy {
    public List<Split> split(BigDecimal total, List<String> users, List<BigDecimal> percents) {
        BigDecimal sum = percents.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        if (sum.compareTo(BigDecimal.valueOf(100)) != 0) throw new IllegalArgumentException("Percent must be 100");
        List<Split> out = new ArrayList<>();
        BigDecimal assigned = BigDecimal.ZERO;
        for (int i = 0; i < users.size(); i++) {
            BigDecimal amt = (i == users.size() - 1)
                ? total.subtract(assigned)                                              // last one gets the rest
                : total.multiply(percents.get(i)).divide(BigDecimal.valueOf(100), 2, RoundingMode.DOWN);
            assigned = assigned.add(amt);
            out.add(new Split(users.get(i), amt));
        }
        return out;
    }
}

public class ExpenseService {
    private final Map<SplitType, SplitStrategy> strategies = Map.of(
        SplitType.EQUAL, new EqualSplit(),
        SplitType.EXACT, new ExactSplit(),
        SplitType.PERCENT, new PercentSplit());

    // owes.get(debtor).get(creditor) = amount
    private final Map<String, Map<String, BigDecimal>> owes = new HashMap<>();

    public synchronized void addExpense(String paidBy, BigDecimal total, SplitType type,
                                        List<String> users, List<BigDecimal> values) {
        for (Split s : strategies.get(type).split(total, users, values)) {
            if (!s.userId().equals(paidBy)) addDebt(s.userId(), paidBy, s.amount());
        }
    }

    private void addDebt(String debtor, String creditor, BigDecimal amount) {
        // cancel against reverse debt first
        BigDecimal reverse = owes.getOrDefault(creditor, Map.of()).getOrDefault(debtor, BigDecimal.ZERO);
        if (reverse.compareTo(amount) >= 0) {
            setDebt(creditor, debtor, reverse.subtract(amount));
        } else {
            setDebt(creditor, debtor, BigDecimal.ZERO);
            BigDecimal net = amount.subtract(reverse);
            BigDecimal existing = owes.getOrDefault(debtor, Map.of()).getOrDefault(creditor, BigDecimal.ZERO);
            setDebt(debtor, creditor, existing.add(net));
        }
    }

    private void setDebt(String debtor, String creditor, BigDecimal v) {
        if (v.signum() == 0) {
            Map<String, BigDecimal> m = owes.get(debtor);
            if (m != null) m.remove(creditor);
        } else {
            owes.computeIfAbsent(debtor, k -> new HashMap<>()).put(creditor, v);
        }
    }

    public synchronized void show(String userId) {
        owes.forEach((debtor, m) -> m.forEach((creditor, amt) -> {
            if (debtor.equals(userId) || creditor.equals(userId))
                System.out.println(debtor + " owes " + creditor + ": " + amt);
        }));
    }
}
```

## Points to mention
- `BigDecimal` for money and an explicit rounding rule. Make the rounding remainder go to a defined person so totals always match.
- Strategy per split type. A new type (by shares) is one new class.
- Validation: exact amounts sum to total, percents sum to 100.

## Simplify debts (follow-up)
1. Compute each user's **net balance** (total owed to them minus total they owe).
2. Put positive balances (creditors) in a max-heap and negative (debtors) in another.
3. Repeatedly match the biggest debtor with the biggest creditor, settle `min(abs(debt), credit)`, push back any remainder.
This gives at most n-1 transactions. Minimising transactions exactly is NP-hard, the heap greedy is the accepted answer.

## Follow-ups
- Groups and per-group balances: add a `Group` entity and key balances by group id.
- Persistence: tables `users`, `expenses`, `expense_splits`, `settlements`. Balances can be derived or maintained in a `balances` table updated in the same transaction.
- Concurrency: each expense is one transaction. Lock rows or use optimistic versions.
- Multi-currency: store currency on the expense and convert at a recorded rate.
