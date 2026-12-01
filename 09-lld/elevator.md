# LLD: elevator system

**Home:** [LLD](09-lld/README.md)

## Requirements
- A building has N floors and M elevators.
- Outside request: a user presses UP or DOWN on a floor.
- Inside request: a user presses a destination floor.
- The system assigns requests to elevators and moves them efficiently.
- Doors, capacity, maintenance and emergency are extras.

## Entities
`Elevator`, `Direction` (UP, DOWN, IDLE), `Request`, `ElevatorController`, `DispatchStrategy`.

## State
An elevator is IDLE, MOVING_UP or MOVING_DOWN. Stops are kept in two sorted sets: stops above (ascending), stops below (descending).

## Scheduling idea (SCAN / "elevator algorithm")
Keep going in the current direction, serving stops on the way. When none are left in that direction, reverse. If there are no stops at all, become IDLE. This avoids starvation and zig-zagging.

## Code
```java
public enum Direction { UP, DOWN, IDLE }

public class Elevator {
    private final int id;
    private int currentFloor = 0;
    private Direction direction = Direction.IDLE;
    private final TreeSet<Integer> upStops = new TreeSet<>();
    private final TreeSet<Integer> downStops = new TreeSet<>(Comparator.reverseOrder());

    public Elevator(int id) { this.id = id; }

    public synchronized void addStop(int floor) {
        if (floor == currentFloor) return;
        if (floor > currentFloor) upStops.add(floor); else downStops.add(floor);
        if (direction == Direction.IDLE) direction = floor > currentFloor ? Direction.UP : Direction.DOWN;
    }

    /** One simulation tick: move one floor. */
    public synchronized void step() {
        switch (direction) {
            case UP -> {
                if (upStops.isEmpty()) { direction = downStops.isEmpty() ? Direction.IDLE : Direction.DOWN; return; }
                currentFloor++;
                if (upStops.remove(currentFloor)) openDoors();
            }
            case DOWN -> {
                if (downStops.isEmpty()) { direction = upStops.isEmpty() ? Direction.IDLE : Direction.UP; return; }
                currentFloor--;
                if (downStops.remove(currentFloor)) openDoors();
            }
            case IDLE -> { }
        }
    }

    private void openDoors() { System.out.println("Elevator " + id + " opens at floor " + currentFloor); }

    /** Lower is better: used by dispatch strategies. */
    public synchronized int costToServe(int floor, Direction wanted) {
        int distance = Math.abs(floor - currentFloor);
        if (direction == Direction.IDLE) return distance;
        boolean onTheWay = (direction == Direction.UP && floor >= currentFloor && wanted == Direction.UP)
                        || (direction == Direction.DOWN && floor <= currentFloor && wanted == Direction.DOWN);
        return onTheWay ? distance : distance + 2 * (upStops.size() + downStops.size()) + 10;
    }

    public int getId() { return id; }
}

public interface DispatchStrategy {
    Elevator choose(List<Elevator> elevators, int floor, Direction wanted);
}

public class LowestCostDispatch implements DispatchStrategy {
    public Elevator choose(List<Elevator> elevators, int floor, Direction wanted) {
        return elevators.stream()
            .min(Comparator.comparingInt(e -> e.costToServe(floor, wanted)))
            .orElseThrow();
    }
}

public class ElevatorController {
    private final List<Elevator> elevators;
    private final DispatchStrategy dispatch;

    public ElevatorController(List<Elevator> elevators, DispatchStrategy dispatch) {
        this.elevators = elevators; this.dispatch = dispatch;
    }

    public void requestPickup(int floor, Direction wanted) {      // button outside
        dispatch.choose(elevators, floor, wanted).addStop(floor);
    }

    public void selectDestination(int elevatorId, int floor) {    // button inside
        elevators.get(elevatorId).addStop(floor);
    }

    public void tick() { elevators.forEach(Elevator::step); }     // driven by a scheduler
}
```

## Notes to say out loud
- Two `TreeSet`s give ordered stops and O(log n) insert. This is the SCAN algorithm.
- `DispatchStrategy` is a Strategy. Swap in "nearest", "least loaded" or zone-based dispatch.
- State could be extracted into State pattern classes (`IdleState`, `MovingUpState`) if behaviours grow (doors, maintenance).
- Each elevator's methods are synchronized because buttons and the tick thread call them concurrently. For production use a single-thread executor per elevator, or a command queue.

## Follow-ups
- Weight limit and overload: reject new stops, show alarm.
- Peak hours (morning up-peak): park idle elevators at the lobby.
- Express elevators and floor access control: filter by allowed floors.
- Observer for floor displays and notifications.
