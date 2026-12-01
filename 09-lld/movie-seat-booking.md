# LLD: movie seat booking

**Home:** [LLD](09-lld/README.md) | **Related:** [Order and payment](08-system-design/case-ecommerce-order-payment.md) | [Ride hailing and booking](08-system-design/case-ride-hailing-or-booking.md)

The key problem: **two users must never book the same seat**.

## Requirements
- A theatre has screens, a screen has shows, a show has seats.
- User views seat availability for a show.
- User selects seats. Seats are **held** for a short time (for example 5 minutes) while paying.
- Payment success confirms the booking. Failure or timeout releases the seats.
- No double booking under concurrent requests.

## Entities
`Show`, `Seat`, `SeatStatus` (AVAILABLE, HELD, BOOKED), `Booking`, `BookingStatus`, `BookingService`.

## Seat state machine
```text
AVAILABLE --hold--> HELD --confirm--> BOOKED
                     |
                     +--timeout / cancel--> AVAILABLE
```

## Code (in memory)
```java
public enum SeatStatus { AVAILABLE, HELD, BOOKED }

public class ShowSeat {
    private final String seatId;
    private SeatStatus status = SeatStatus.AVAILABLE;
    private String heldBy;
    private Instant holdExpiresAt;

    public ShowSeat(String seatId) { this.seatId = seatId; }

    // each seat has its own lock via synchronized methods
    synchronized boolean tryHold(String userId, Instant now, Duration ttl) {
        expireIfNeeded(now);
        if (status != SeatStatus.AVAILABLE) return false;
        status = SeatStatus.HELD;
        heldBy = userId;
        holdExpiresAt = now.plus(ttl);
        return true;
    }

    synchronized boolean confirm(String userId, Instant now) {
        expireIfNeeded(now);
        if (status != SeatStatus.HELD || !userId.equals(heldBy)) return false;
        status = SeatStatus.BOOKED;
        return true;
    }

    synchronized void release(String userId) {
        if (status == SeatStatus.HELD && userId.equals(heldBy)) {
            status = SeatStatus.AVAILABLE;
            heldBy = null;
        }
    }

    private void expireIfNeeded(Instant now) {
        if (status == SeatStatus.HELD && now.isAfter(holdExpiresAt)) {
            status = SeatStatus.AVAILABLE;
            heldBy = null;
        }
    }
    public String getSeatId() { return seatId; }
}

public class BookingService {
    private final Map<String, ShowSeat> seats;        // seatId -> seat for one show
    private final Clock clock;
    private static final Duration HOLD = Duration.ofMinutes(5);

    public BookingService(Map<String, ShowSeat> seats, Clock clock) { this.seats = seats; this.clock = clock; }

    /** All-or-nothing hold of several seats. */
    public boolean holdSeats(String userId, List<String> seatIds) {
        List<String> sorted = seatIds.stream().sorted().toList();   // fixed order avoids deadlock
        List<ShowSeat> held = new ArrayList<>();
        for (String id : sorted) {
            ShowSeat s = seats.get(id);
            if (s != null && s.tryHold(userId, clock.instant(), HOLD)) {
                held.add(s);
            } else {
                held.forEach(h -> h.release(userId));                // roll back
                return false;
            }
        }
        return true;
    }

    public boolean confirm(String userId, List<String> seatIds) {
        // call after payment success
        return seatIds.stream().allMatch(id -> seats.get(id).confirm(userId, clock.instant()));
    }
}
```
Because every seat has its own lock, users picking different seats never block each other. Sorting the seat ids gives a global order and avoids deadlock when two users pick overlapping sets.

## In a real system (database)
In-memory locks do not work across several app servers. Use the database:
```sql
-- optimistic: succeeds only if the seat is still available
UPDATE show_seat
   SET status = 'HELD', held_by = :user, hold_expires_at = now() + interval '5 minutes'
 WHERE show_id = :show AND seat_id = :seat
   AND (status = 'AVAILABLE' OR (status = 'HELD' AND hold_expires_at < now()));
-- rows affected = 1 means you got it; 0 means someone else did
```
- Or `SELECT ... FOR UPDATE` on the seat rows inside a transaction (pessimistic).
- Or a `@Version` column with JPA optimistic locking.
- A unique constraint on `(show_id, seat_id)` in the `booking_seat` table is the final safety net.
- Expired holds: a scheduled job, or check the expiry in the update as above. Redis `SET key NX EX 300` also works for temporary holds.

## Follow-ups
| Question | Answer |
|----------|--------|
| Payment succeeded after hold expired? | Re-check the seat inside the confirm transaction. If lost, refund automatically. |
| Hot show, thousands of users? | Queue or waiting room, rate limit, serve seat map from cache, write path stays on the DB. |
| Different pricing per seat class? | `PricingStrategy` or a price field on the seat category. |
| Notify user of booking? | Publish `BookingConfirmed` event, listener sends email (Observer / Kafka). |
