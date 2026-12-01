# LLD: vending machine (State pattern)

**Home:** [LLD](09-lld/README.md)

## Requirements
- Machine holds products with prices and quantities.
- User inserts money, selects a product, receives the product and change.
- Handle: no money, not enough money, out of stock, cancel with refund.

## Why State pattern
Behaviour of `insertMoney`, `select`, `dispense`, `cancel` depends on the current state. Without State you get big `if (state == ...)` blocks in every method. With State each state class handles only what is valid for it.

```text
IDLE --insert money--> HAS_MONEY --select (enough money, in stock)--> DISPENSING --> IDLE
HAS_MONEY --cancel--> IDLE (refund)
```

## Code
```java
public record Product(String code, String name, int priceCents) {}

public class Inventory {
    private final Map<String, Product> products = new HashMap<>();
    private final Map<String, Integer> stock = new HashMap<>();
    public void add(Product p, int qty) { products.put(p.code(), p); stock.merge(p.code(), qty, Integer::sum); }
    public Optional<Product> find(String code) { return Optional.ofNullable(products.get(code)); }
    public boolean inStock(String code) { return stock.getOrDefault(code, 0) > 0; }
    public void take(String code) { stock.merge(code, -1, Integer::sum); }
}

public interface VendingState {
    void insertMoney(VendingMachine m, int cents);
    void select(VendingMachine m, String code);
    void cancel(VendingMachine m);
}

public class IdleState implements VendingState {
    public void insertMoney(VendingMachine m, int cents) {
        m.addBalance(cents);
        m.setState(new HasMoneyState());
    }
    public void select(VendingMachine m, String code) { throw new IllegalStateException("Insert money first"); }
    public void cancel(VendingMachine m) { /* nothing to refund */ }
}

public class HasMoneyState implements VendingState {
    public void insertMoney(VendingMachine m, int cents) { m.addBalance(cents); }

    public void select(VendingMachine m, String code) {
        Product p = m.inventory().find(code).orElseThrow(() -> new IllegalArgumentException("Unknown product"));
        if (!m.inventory().inStock(code)) throw new IllegalStateException("Out of stock");
        if (m.balance() < p.priceCents()) throw new IllegalStateException("Need " + (p.priceCents() - m.balance()) + " more");
        m.setState(new DispensingState());
        m.dispense(p);                                   // gives product and change, then returns to Idle
    }

    public void cancel(VendingMachine m) {
        m.refund();
        m.setState(new IdleState());
    }
}

public class DispensingState implements VendingState {
    public void insertMoney(VendingMachine m, int cents) { throw new IllegalStateException("Dispensing, wait"); }
    public void select(VendingMachine m, String code)    { throw new IllegalStateException("Dispensing, wait"); }
    public void cancel(VendingMachine m)                 { throw new IllegalStateException("Dispensing, wait"); }
}

public class VendingMachine {
    private final Inventory inventory;
    private VendingState state = new IdleState();
    private int balanceCents;

    public VendingMachine(Inventory inventory) { this.inventory = inventory; }

    // public API delegates to the current state
    public synchronized void insertMoney(int cents) { state.insertMoney(this, cents); }
    public synchronized void select(String code)    { state.select(this, code); }
    public synchronized void cancel()               { state.cancel(this); }

    void dispense(Product p) {
        inventory.take(p.code());
        int change = balanceCents - p.priceCents();
        balanceCents = 0;
        System.out.println("Dispensed " + p.name() + ", change " + change);
        state = new IdleState();
    }
    void refund() { System.out.println("Refund " + balanceCents); balanceCents = 0; }
    void addBalance(int c) { balanceCents += c; }
    int balance() { return balanceCents; }
    Inventory inventory() { return inventory; }
    void setState(VendingState s) { state = s; }
}
```

## Design points
- State classes are stateless, so a single shared instance each (or enum singletons) is fine instead of `new` each time.
- Money is stored as integer cents. No floating point.
- Change making: if coins have limited stock, use greedy (works for canonical coin systems) or DP, and reject the sale if exact change is impossible.
- All public methods are `synchronized`: one customer at a time. Hardware events would be queued.

## Follow-ups
- Add card payment: `PaymentStrategy` (cash, card) behind a `PaymentProcessor`.
- Maintenance mode state, and an admin API for restock.
- Observer for low-stock alerts.
- Persist inventory and audit log of sales.
