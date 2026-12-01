# LLD: notification service

**Home:** [LLD](09-lld/README.md) | **System design view:** [Notification system](08-system-design/case-notification-system.md)

## Requirements
- Send notifications by EMAIL, SMS and PUSH.
- Users choose which channels they want per notification type.
- Templates with placeholders.
- A channel can fail, so retry. New channels should be easy to add.
- Don't block the caller (async).

## Patterns
- **Strategy:** each channel is a `NotificationChannel`.
- **Factory / registry:** pick a channel by type.
- **Observer or event bus:** business code publishes `NotificationRequested`, the service listens.
- **Template method / Builder:** compose messages.
- **Decorator:** add retry and logging around any channel.

## Code
```java
public enum ChannelType { EMAIL, SMS, PUSH }

public record Notification(String userId, String type, Map<String, String> params) {}
public record Rendered(String subject, String body) {}

public interface NotificationChannel {
    ChannelType type();
    void send(String userId, Rendered message) throws Exception;
}

public class EmailChannel implements NotificationChannel {
    private final UserDirectory users;
    private final MailClient mail;
    EmailChannel(UserDirectory users, MailClient mail) { this.users = users; this.mail = mail; }
    public ChannelType type() { return ChannelType.EMAIL; }
    public void send(String userId, Rendered m) throws Exception { mail.send(users.email(userId), m.subject(), m.body()); }
}
// SmsChannel and PushChannel are the same shape

// Decorator: retry with backoff around any channel
public class RetryingChannel implements NotificationChannel {
    private final NotificationChannel delegate;
    private final int maxAttempts;
    RetryingChannel(NotificationChannel d, int maxAttempts) { this.delegate = d; this.maxAttempts = maxAttempts; }
    public ChannelType type() { return delegate.type(); }
    public void send(String userId, Rendered m) throws Exception {
        for (int attempt = 1; ; attempt++) {
            try { delegate.send(userId, m); return; }
            catch (Exception e) {
                if (attempt >= maxAttempts) throw e;
                Thread.sleep((long) (200 * Math.pow(2, attempt)) + ThreadLocalRandom.current().nextInt(100));   // backoff + jitter
            }
        }
    }
}

public interface TemplateEngine { Rendered render(String type, Map<String, String> params); }

public interface PreferenceStore { Set<ChannelType> channelsFor(String userId, String type); }

public class NotificationService {
    private final Map<ChannelType, NotificationChannel> channels;
    private final PreferenceStore prefs;
    private final TemplateEngine templates;
    private final ExecutorService pool = Executors.newFixedThreadPool(8);

    public NotificationService(List<NotificationChannel> list, PreferenceStore prefs, TemplateEngine templates) {
        this.channels = list.stream().collect(Collectors.toMap(NotificationChannel::type, c -> c));
        this.prefs = prefs;
        this.templates = templates;
    }

    public void notify(Notification n) {
        Rendered message = templates.render(n.type(), n.params());
        for (ChannelType ct : prefs.channelsFor(n.userId(), n.type())) {
            NotificationChannel ch = channels.get(ct);
            if (ch == null) continue;
            pool.submit(() -> {
                try { ch.send(n.userId(), message); }
                catch (Exception e) { /* send to dead-letter store, metric, alert */ }
            });
        }
    }
}
```

## Design points
- Open for extension: add `WhatsAppChannel` by implementing the interface, no change to `NotificationService`.
- One channel failing must not block or fail the others (separate tasks).
- Idempotency: include a notification id and skip if already sent (retries may duplicate).
- Rate limit per user and per channel. Quiet hours and priority (OTP is urgent, marketing is not).
- In production the `pool` becomes a message queue (Kafka, SQS): publish the request, workers send, failures go to a retry topic then a DLQ. See [Messaging and streaming](08-system-design/messaging-and-streaming.md).
- Track status (QUEUED, SENT, FAILED, DELIVERED) in a table for support and audits.

## Follow-ups
- Batching and digests ("5 new comments").
- Localisation of templates.
- User unsubscribe and legal opt-out checks.
- Provider failover (SMS provider A down, use B): `FailoverChannel` decorator or a chain.
