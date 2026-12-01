# Secure coding for Java backends (OWASP)

**Level:** SDE-2 / SDE-3
**Home:** [Spring interview](05-spring-boot/interview/README.md) | **Related:** [Security (Spring)](05-spring-boot/interview/security.md) | [Reliability and security (design)](08-system-design/reliability-and-security.md)

Senior interviews ask "how do you make this API secure" and "what is wrong with this code". Know the common attacks, the cause, and the Java fix.

---

## 1. OWASP Top 10 mapped to Java work
| Risk | What it means | Fix in a Spring app |
|------|---------------|---------------------|
| Broken access control | User A reads or changes user B's data (IDOR) | Check ownership in the service, not just the role. `@PreAuthorize("@perm.canView(#id, authentication)")`. Deny by default. |
| Cryptographic failures | Plain text secrets, weak hashing, no TLS | TLS everywhere. `BCryptPasswordEncoder` / Argon2 for passwords. AES-GCM for data. Secrets in a vault. |
| Injection | Untrusted input becomes code (SQL, command, LDAP, JNDI) | Parameterised queries. Never concatenate SQL. Avoid shell calls. |
| Insecure design | Missing threat model, no rate limits | Threat-model features. Limits, quotas, idempotency. |
| Security misconfiguration | Defaults, open actuator, verbose errors, permissive CORS | Lock down `/actuator`, turn off stack traces in responses, restrict CORS to known origins. |
| Vulnerable components | Old libraries with known CVEs (Log4Shell) | Dependency scanning (OWASP Dependency-Check, Dependabot, Snyk). Keep Spring Boot updated. |
| Auth failures | Weak passwords, no lockout, session fixation, long-lived tokens | Rate limit login, MFA, short access tokens with refresh tokens, rotate session id after login. |
| Integrity failures | Unsigned updates, unsafe deserialisation | Never deserialise untrusted Java objects. Verify signatures and checksums in the pipeline. |
| Logging and monitoring failures | No audit trail, or secrets in logs | Log security events (login, access denied) without secrets or PII. Alert on anomalies. |
| SSRF | Server fetches an attacker-chosen URL (reaches internal services, cloud metadata) | Allow-list hosts, block private IP ranges, don't follow redirects blindly. |

## 2. SQL injection
```java
// VULNERABLE
String sql = "SELECT * FROM users WHERE email = '" + email + "'";     // email = ' OR '1'='1

// SAFE: JDBC
PreparedStatement ps = conn.prepareStatement("SELECT * FROM users WHERE email = ?");
ps.setString(1, email);

// SAFE: Spring Data JPA / JPQL with parameters
@Query("select u from User u where u.email = :email")
Optional<User> findByEmail(@Param("email") String email);
```
Things parameters cannot protect: table names, column names and `ORDER BY` direction. Validate those against an allow-list (`Set.of("name","createdAt")`).
HQL/JPQL and native queries are injectable if you concatenate. Criteria API and derived queries are safe.

## 3. XSS and CSRF
- **XSS:** attacker script runs in a user's browser. Fix: encode output for the context (HTML, attribute, JS), use a templating engine that escapes by default, set a `Content-Security-Policy` header, and set cookies `HttpOnly`. For JSON APIs, return `Content-Type: application/json` and don't render untrusted HTML.
- **CSRF:** a malicious site makes the browser send a request with the user's cookies. Needed only when you use **cookie-based** auth. Fix: CSRF tokens (Spring Security default), `SameSite=Lax/Strict` cookies. For stateless APIs using `Authorization: Bearer` headers, CSRF does not apply and is usually disabled deliberately.
- **CORS** is a browser rule, not a security control for your API. Use an allow-list of origins. Don't combine `*` with credentials.

## 4. Authentication and sessions
- Store passwords with **bcrypt, scrypt or Argon2** (slow, salted). Never MD5 or plain SHA.
```java
@Bean PasswordEncoder encoder() { return new BCryptPasswordEncoder(12); }
```
- **JWT:** sign with a strong key (HS256 secret of 256 bits or RS256/ES256). Validate `exp`, `iss`, `aud`, algorithm. Keep access tokens short (5 to 15 minutes). Keep refresh tokens server-side revocable and rotate them. Never store secrets in the payload (it is only base64, not encrypted). Beware `alg: none` and algorithm confusion.
- **Where to store tokens in a browser:** HttpOnly + Secure + SameSite cookie resists XSS theft. `localStorage` is readable by any script. Trade-off: cookies need CSRF protection.
- **OAuth2 / OIDC:** use the authorisation code flow with PKCE for browser and mobile apps. Client credentials for service-to-service. Don't use the implicit flow.
- Login protection: rate limit by IP and account, generic error messages ("invalid credentials"), lockout or backoff, MFA for sensitive accounts.
- Authorisation **at the object level** every time: `order.getUserId().equals(currentUser.id())`.

## 5. Input handling
- Validate at the boundary: Bean Validation (`@Valid`, `@NotBlank`, `@Size`, `@Pattern`), type-safe DTOs, request size limits, and upload checks (size, content type by content not extension, store outside the web root, random file names).
- **Mass assignment:** don't bind request JSON straight to a JPA entity. Use DTOs, so users can't set `role`, `price` or `isAdmin`.
- **Path traversal:** `../../etc/passwd`. Normalise and check the resolved path starts with the allowed base directory.
```java
Path base = Path.of("/data/uploads").toRealPath();
Path target = base.resolve(userFile).normalize();
if (!target.startsWith(base)) throw new SecurityException("bad path");
```
- **Deserialisation:** avoid `ObjectInputStream` on untrusted data. Configure Jackson without default typing (`enableDefaultTyping` has caused RCE bugs).
- **XXE:** disable external entities in XML parsers.
- **Regex DoS:** avoid nested quantifiers on untrusted input, or set time limits.

## 6. Secrets and configuration
- Not in git, not in images. Use env vars injected by the platform, a secrets manager (Vault, AWS Secrets Manager) or encrypted config.
- Rotate keys. Use separate credentials per environment and per service with least privilege (a DB user without DDL rights).
- `.gitignore` and a pre-commit scan (gitleaks). If a secret leaks, **rotate it**, deleting the commit is not enough.
- Don't log passwords, tokens, card numbers or full PII. Mask them.

## 7. Transport and headers
- HTTPS only, HSTS (`Strict-Transport-Security`), TLS 1.2+.
- Spring Security sets useful defaults: `X-Content-Type-Options`, `X-Frame-Options`, cache controls.
- Return generic errors to clients, details in logs. Use `ProblemDetail` without stack traces.
- Secure the actuator: expose only `health` and `info` publicly, the rest behind auth or on a separate management port.

## 8. Spring Security pointers
```java
@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    http.csrf(csrf -> csrf.disable())                                  // stateless token API only
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(a -> a
            .requestMatchers("/actuator/health", "/auth/**").permitAll()
            .requestMatchers("/admin/**").hasRole("ADMIN")
            .anyRequest().authenticated())                             // deny by default
        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()));
    return http.build();
}
```
- Method security: `@EnableMethodSecurity` then `@PreAuthorize`.
- Order of rules matters (first match wins). Put the specific ones first and `anyRequest().authenticated()` last.

## 9. Interview answers
**Q: How do you prevent IDOR?**
Authorise per object. Look up the resource by id **and** the current user (`findByIdAndOwnerId`) or check ownership in the service. Use unguessable ids as extra defence, not as the only one.

**Q: JWT vs session?**
Sessions are server state, easy to revoke, need sticky or shared storage. JWT is stateless and scales well but is hard to revoke before expiry, so keep it short-lived with refresh tokens and a deny list when needed.

**Q: How do you store passwords?**
A slow salted hash (bcrypt/Argon2) with a per-user salt. Never reversible encryption. Plus rate limiting and breach checks.

**Q: What would you check in a security review of a new endpoint?**
Authentication, object-level authorisation, input validation, output encoding, rate limit, audit log, error messages, secrets, and dependency versions.

**Q: A library you use has a critical CVE. What do you do?**
Check if the vulnerable code path is used, upgrade or apply the vendor mitigation, redeploy, and add a scanner to CI so it is caught next time.
