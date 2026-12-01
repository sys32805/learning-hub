# LLD: parking lot

**Home:** [LLD](09-lld/README.md)

## Requirements
- Multiple floors, each with slots of types: MOTORCYCLE, CAR, TRUCK.
- Vehicle enters: system assigns a free slot that fits and issues a ticket.
- Vehicle exits: system computes the fee from the duration and frees the slot.
- Pricing differs per vehicle type and can change later.
- Out of scope: payment gateway details, UI.

## Entities
`Vehicle`, `VehicleType` (enum), `ParkingSlot`, `ParkingFloor`, `Ticket`, `ParkingLot` (the facade), plus strategies `SlotAllocationStrategy` and `PricingStrategy`.

## Relationships
```text
ParkingLot  has many  ParkingFloor  has many  ParkingSlot
ParkingLot  uses      SlotAllocationStrategy, PricingStrategy
Ticket      links     Vehicle + ParkingSlot + entry time
```

## Code
```java
public enum VehicleType { MOTORCYCLE, CAR, TRUCK }

public record Vehicle(String plate, VehicleType type) {}

public class ParkingSlot {
    private final String id;
    private final VehicleType type;
    private Vehicle parked;                         // null = free

    public ParkingSlot(String id, VehicleType type) { this.id = id; this.type = type; }

    public boolean isFree() { return parked == null; }
    public boolean fits(Vehicle v) { return v.type() == type; }

    public void park(Vehicle v) {
        if (!isFree() || !fits(v)) throw new IllegalStateException("Slot unavailable " + id);
        parked = v;
    }
    public void free() { parked = null; }
    public String getId() { return id; }
}

public class ParkingFloor {
    private final int number;
    private final List<ParkingSlot> slots;
    public ParkingFloor(int number, List<ParkingSlot> slots) { this.number = number; this.slots = slots; }
    public List<ParkingSlot> getSlots() { return slots; }
}

public class Ticket {
    private final String id = UUID.randomUUID().toString();
    private final Vehicle vehicle;
    private final ParkingSlot slot;
    private final Instant entryTime;
    public Ticket(Vehicle v, ParkingSlot s, Instant t) { vehicle = v; slot = s; entryTime = t; }
    public Vehicle getVehicle() { return vehicle; }
    public ParkingSlot getSlot() { return slot; }
    public Instant getEntryTime() { return entryTime; }
    public String getId() { return id; }
}

// Strategy 1: which slot to choose
public interface SlotAllocationStrategy {
    Optional<ParkingSlot> findSlot(List<ParkingFloor> floors, Vehicle vehicle);
}

public class NearestFloorFirst implements SlotAllocationStrategy {
    @Override
    public Optional<ParkingSlot> findSlot(List<ParkingFloor> floors, Vehicle v) {
        for (ParkingFloor f : floors)
            for (ParkingSlot s : f.getSlots())
                if (s.isFree() && s.fits(v)) return Optional.of(s);
        return Optional.empty();
    }
}

// Strategy 2: how to charge
public interface PricingStrategy {
    BigDecimal fee(VehicleType type, Duration parkedFor);
}

public class HourlyPricing implements PricingStrategy {
    private final Map<VehicleType, BigDecimal> ratePerHour = Map.of(
        VehicleType.MOTORCYCLE, new BigDecimal("10"),
        VehicleType.CAR,        new BigDecimal("30"),
        VehicleType.TRUCK,      new BigDecimal("60"));

    @Override
    public BigDecimal fee(VehicleType type, Duration d) {
        long hours = Math.max(1, (d.toMinutes() + 59) / 60);      // round up, minimum 1 hour
        return ratePerHour.get(type).multiply(BigDecimal.valueOf(hours));
    }
}

// Facade
public class ParkingLot {
    private final List<ParkingFloor> floors;
    private final SlotAllocationStrategy allocator;
    private final PricingStrategy pricing;
    private final Map<String, Ticket> active = new ConcurrentHashMap<>();
    private final Clock clock;

    public ParkingLot(List<ParkingFloor> floors, SlotAllocationStrategy a, PricingStrategy p, Clock clock) {
        this.floors = floors; this.allocator = a; this.pricing = p; this.clock = clock;
    }

    public synchronized Ticket enter(Vehicle v) {
        ParkingSlot slot = allocator.findSlot(floors, v)
            .orElseThrow(() -> new IllegalStateException("Lot full for " + v.type()));
        slot.park(v);
        Ticket t = new Ticket(v, slot, clock.instant());
        active.put(t.getId(), t);
        return t;
    }

    public synchronized BigDecimal exit(String ticketId) {
        Ticket t = active.remove(ticketId);
        if (t == null) throw new IllegalArgumentException("Invalid ticket");
        Duration d = Duration.between(t.getEntryTime(), clock.instant());
        t.getSlot().free();
        return pricing.fee(t.getVehicle().type(), d);
    }
}
```
`Clock` is injected so tests can control time.

## Design choices to say out loud
- **Strategy** for allocation and pricing: new rules do not edit `ParkingLot`.
- **Enum + map** for rates. A new vehicle type is one enum value and one rate.
- **Money** uses `BigDecimal`, never `double`.
- `enter` and `exit` are `synchronized` so two cars never take the same slot. For scale use a lock per floor or an atomic `compareAndSet` on slot state.

## Follow-ups
| Question | Answer |
|----------|--------|
| Big vehicle in a bigger slot? | Change `fits` to a compatibility rule, or let strategy pick the smallest slot that fits. |
| Many entry gates? | Gates call the same `ParkingLot` service. Add a per-slot lock or optimistic update. |
| Persist data? | Entities become tables (slot, ticket). Allocation uses `SELECT ... FOR UPDATE SKIP LOCKED` or optimistic version. |
| Reservation? | Slot state enum FREE, RESERVED, OCCUPIED with an expiry. |
| EV charging slots? | New slot type plus decorator on pricing. |
