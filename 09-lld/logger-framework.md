# LLD: logging framework

**Home:** [LLD](09-lld/README.md)

## Requirements
- Levels: DEBUG, INFO, WARN, ERROR. A logger has a minimum level.
- Multiple destinations (console, file) at once.
- Format is configurable.
- Thread-safe. Logging must not slow the application much (async option).

## Patterns
- **Chain of Responsibility** or a list of **appenders** (Observer-like): one log event goes to several destinations.
- **Strategy** for formatting.
- **Singleton / factory** for getting a logger by name.

## Code
```java
public enum LogLevel { DEBUG, INFO, WARN, ERROR }

public record LogEvent(Instant time, LogLevel level, String logger, String message, String thread) {}

public interface Formatter { String format(LogEvent e); }

public class SimpleFormatter implements Formatter {
    public String format(LogEvent e) {
        return "%s [%s] %-5s %s - %s".formatted(e.time(), e.thread(), e.level(), e.logger(), e.message());
    }
}

public interface Appender { void append(LogEvent e); }

public class ConsoleAppender implements Appender {
    private final Formatter formatter;
    public ConsoleAppender(Formatter f) { this.formatter = f; }
    public void append(LogEvent e) { System.out.println(formatter.format(e)); }
}

public class FileAppender implements Appender, AutoCloseable {
    private final Formatter formatter;
    private final BufferedWriter out;
    public FileAppender(Path file, Formatter f) throws IOException {
        this.formatter = f;
        this.out = Files.newBufferedWriter(file, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
    }
    public synchronized void append(LogEvent e) {                // one writer at a time
        try { out.write(formatter.format(e)); out.newLine(); out.flush(); }
        catch (IOException ex) { /* never throw from logging, report to stderr */ System.err.println(ex); }
    }
    public void close() throws IOException { out.close(); }
}

public class Logger {
    private final String name;
    private volatile LogLevel minLevel;
    private final List<Appender> appenders;                      // CopyOnWriteArrayList: reads far outnumber writes

    Logger(String name, LogLevel min, List<Appender> appenders) { this.name = name; this.minLevel = min; this.appenders = appenders; }

    public boolean isEnabled(LogLevel l) { return l.ordinal() >= minLevel.ordinal(); }

    public void log(LogLevel level, String msg) {
        if (!isEnabled(level)) return;                           // cheap check first
        LogEvent e = new LogEvent(Instant.now(), level, name, msg, Thread.currentThread().getName());
        for (Appender a : appenders) a.append(e);
    }
    public void info(String m)  { log(LogLevel.INFO, m); }
    public void error(String m) { log(LogLevel.ERROR, m); }
    public void debug(String m) { log(LogLevel.DEBUG, m); }
}

public final class LoggerFactory {
    private static final Map<String, Logger> LOGGERS = new ConcurrentHashMap<>();
    private static final List<Appender> APPENDERS = new CopyOnWriteArrayList<>(List.of(new ConsoleAppender(new SimpleFormatter())));
    private LoggerFactory() {}
    public static Logger get(String name) { return LOGGERS.computeIfAbsent(name, n -> new Logger(n, LogLevel.INFO, APPENDERS)); }
    public static void addAppender(Appender a) { APPENDERS.add(a); }
}
```
Usage: `Logger log = LoggerFactory.get("OrderService"); log.info("order placed");`

## Making it asynchronous
`Logger.log` puts the event on a bounded `BlockingQueue<LogEvent>`. One background thread takes events and calls appenders. Decide what to do when the queue is full: drop DEBUG events, block, or drop oldest. Flush on shutdown with a shutdown hook.
```java
class AsyncAppender implements Appender {
    private final BlockingQueue<LogEvent> queue = new ArrayBlockingQueue<>(10_000);
    private final Appender delegate;
    AsyncAppender(Appender delegate) {
        this.delegate = delegate;
        Thread t = new Thread(() -> { try { while (true) delegate.append(queue.take()); } catch (InterruptedException ignored) {} }, "log-writer");
        t.setDaemon(true); t.start();
    }
    public void append(LogEvent e) { if (!queue.offer(e)) { /* queue full: drop, count dropped */ } }
}
```

## Follow-ups
- Per-appender level filters (error log file only gets ERROR). Add `level` to `Appender`, or a `Filter` chain.
- Log rotation by size or date. Compression and retention.
- MDC: thread-local context (request id) added to every event.
- Hierarchical loggers (`com.shop` inherits the config of the parent).
- Lazy messages: `log.debug(() -> expensive())` or `{}` placeholders so strings are only built if enabled.
- Real frameworks: SLF4J facade plus Logback or Log4j2 (async appenders use a ring buffer).
