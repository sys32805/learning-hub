# API design for senior engineers

**Basics:** [REST API](07-rest-api/README.md) | **Related:** [Spring REST and Web](05-spring-boot/interview/rest-web.md) | [Rate limiter](08-system-design/case-rate-limiter.md)

The basics page covers methods and status codes. Senior rounds ask how you design an API that clients can depend on for years.

---

## 1. Design process
1. List the clients and their use cases (not the database tables).
2. Name the resources and relationships. Keep URLs stable and nouns plural.
3. Decide the operations, status codes, and error model.
4. Decide pagination, filtering, sorting, versioning, idempotency, auth.
5. Write the contract first (OpenAPI), review it, then implement.
6. Think about evolution: how will you add fields and retire endpoints?

## 2. Pagination
| Style | Request | Pros | Cons |
|-------|---------|------|------|
| Offset | `?page=3&size=20` | Simple, jump to a page | Slow for big offsets, duplicates or gaps if data changes |
| Keyset / cursor | `?after=<cursor>&limit=20` | Stable, fast on indexed columns | No jump to page N |

```json
{ "items": [ ... ], "nextCursor": "eyJpZCI6MTIzfQ==", "hasMore": true }
```
The cursor is an opaque encoded `(sortKey, id)`. SQL: `WHERE (created_at, id) < (:c, :id) ORDER BY created_at DESC, id DESC LIMIT 20`. Always cap `size` (for example max 100).

## 3. Filtering, sorting, field selection
`GET /orders?status=PAID&from=2026-01-01&sort=-createdAt&fields=id,total`. Validate against an allow-list of sortable and filterable fields (also protects from SQL injection and unindexed queries).

## 4. Idempotency
- GET, PUT, DELETE should be idempotent by design.
- POST that creates something (payment, order) needs an **`Idempotency-Key`** header: the server stores the key with the response for 24 hours. A retry with the same key returns the stored response instead of creating another record.
```java
@PostMapping("/payments")
ResponseEntity<Payment> pay(@RequestHeader("Idempotency-Key") String key, @RequestBody PayRequest req) {
    return idempotency.execute(key, req, () -> paymentService.charge(req));   // unique constraint on key
}
```
- Use a unique DB constraint so two concurrent requests with one key can't both succeed.

## 5. Concurrency control
Use `ETag` / `If-Match` or a `version` field for optimistic locking on updates. A stale version returns **412 Precondition Failed** (or 409). It prevents lost updates when two users edit the same resource.

## 6. Error model
Use one consistent format. Spring 6 supports RFC 7807 `ProblemDetail`:
```json
{
  "type": "https://api.example.com/errors/validation",
  "title": "Validation failed",
  "status": 400,
  "detail": "qty must be greater than 0",
  "instance": "/api/v1/orders",
  "errors": [{ "field": "items[0].qty", "message": "must be greater than 0" }],
  "traceId": "9f1c2e..."
}
```
- 400 malformed or invalid, 401 not authenticated, 403 not allowed, 404 not found, 409 conflict, 422 semantic validation, 429 rate limit with `Retry-After`, 5xx server errors.
- Never leak stack traces or SQL. Always include a `traceId` so support can find the log.
- Don't return 200 with an error inside the body.

## 7. Versioning and compatibility
**Backward-compatible changes (no new version):** adding optional request fields, adding response fields, adding endpoints.
**Breaking changes (new version or migration):** removing or renaming fields, changing types or meaning, making a field required, changing status codes.
Rules: clients must ignore unknown fields (tolerant reader). Don't reuse a field for another meaning. Deprecate with a `Deprecation` / `Sunset` header and a date, track usage, then remove.
URL versioning (`/v1/`) is the most common and the easiest to explain.

## 8. Long-running operations
Return **202 Accepted** with a `Location` of a status resource:
```text
POST /reports            -> 202, Location: /reports/77
GET  /reports/77         -> { "status": "RUNNING" } ... { "status": "DONE", "downloadUrl": "..." }
```
Or webhooks / events to notify the caller. Don't hold an HTTP request open for minutes.

## 9. Bulk and partial operations
- Bulk create with per-item results (207 Multi-Status style) so one bad item doesn't hide others, or make the batch atomic and say so.
- `PATCH` with JSON Merge Patch (`application/merge-patch+json`) or JSON Patch for partial updates.
- Limit batch size.

## 10. Security and limits
- Auth on every endpoint, object-level authorisation, least privilege scopes ([Secure coding](05-spring-boot/interview/owasp-secure-coding.md)).
- Rate limit per client and per endpoint. Return `429` and `X-RateLimit-*` or `Retry-After`.
- Request size and timeout limits. Validate and allow-list inputs.
- Don't expose internal ids or DB structure if you can avoid it. Use DTOs, not entities.

## 11. Performance
- Return only needed fields. Compress responses (gzip).
- Cache: `Cache-Control`, `ETag` with `If-None-Match` (304) for read-heavy resources.
- Avoid N+1 queries behind a list endpoint ([Indexes and tuning](10-database/indexes-and-query-tuning.md)).
- Set timeouts on every downstream call.

## 12. Documentation and testing
- OpenAPI/Swagger generated from code (springdoc) or contract-first. Examples for every endpoint.
- Contract tests (Spring Cloud Contract, Pact) so providers don't break consumers.
- Consistent naming (`camelCase` JSON), ISO-8601 UTC timestamps, money as integer minor units or decimal strings (never floating point), and enum values documented.

## 13. REST vs gRPC vs GraphQL
| | REST/JSON | gRPC | GraphQL |
|--|-----------|------|---------|
| Best for | Public and web APIs | Internal service to service, low latency | Many clients with different data needs |
| Contract | OpenAPI | Protobuf (strict, generated) | Schema |
| Streaming | Limited (SSE, WebSocket) | Built in | Subscriptions |
| Caching | Easy (HTTP) | Harder | Harder |
| Risks | Over/under-fetching | Browser support needs proxy | N+1 resolvers, expensive queries need limits |

## 14. Interview answers
**Q: Design the API for an e-commerce order.**
Resources: `/orders`, `/orders/{id}`, `/orders/{id}/items`, `/orders/{id}/cancel` (POST for an action). `POST /orders` with `Idempotency-Key`, returns 201 and `Location`. List with cursor pagination and filters. Optimistic version on updates. Events (`OrderPlaced`) for other services.

**Q: How do you change an API without breaking clients?**
Add, don't change. Tolerant readers. Version when breaking. Deprecate with notice, measure usage, then remove.

**Q: PUT vs PATCH?**
PUT replaces the whole resource and is idempotent. PATCH changes some fields. Use PATCH for large resources and partial edits.

**Q: How do you prevent duplicate payments on retry?**
Idempotency key with a unique constraint, store the first result, return it for repeats.
