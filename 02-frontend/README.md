# 02 - Frontend basics for a backend developer

**Files:** [frontend folder on GitHub](https://github.com/sys32805/learning-hub/tree/main/02-frontend) (`1-HTML`, `2-CSS` practice files).

A senior Java developer is not expected to be a frontend expert, but should understand how browsers talk to APIs, because many bugs and security issues live there.

## 1. What a browser does with your API
1. Sends an HTTP request (method, headers, cookies, body).
2. Applies rules: **same-origin policy**, **CORS**, cookie flags, CSP.
3. Runs JavaScript that calls your API with `fetch`.
```js
const res = await fetch('/api/v1/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
  body: JSON.stringify({ customerId: 10 })
});
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const order = await res.json();
```

## 2. CORS in one minute
- The browser blocks a page from `https://app.example.com` calling `https://api.example.com` unless the API says it is allowed with `Access-Control-Allow-Origin`.
- "Non-simple" requests (JSON content type, custom headers, PUT/DELETE) trigger a **preflight** `OPTIONS` request first.
- CORS protects the user's browser, it is **not** server security. Tools like curl ignore it.
- Spring: `@CrossOrigin` or a `CorsConfigurationSource` bean with an explicit origin list. Don't use `*` with credentials.

## 3. Cookies and tokens
| Where | Pros | Cons |
|-------|------|------|
| HttpOnly + Secure + SameSite cookie | Scripts can't read it (XSS resistant) | Needs CSRF protection |
| `localStorage` / memory + Bearer header | No CSRF | Any XSS can steal it |

## 4. HTML, CSS, JS concepts to know
- DOM, events, event bubbling, `async/await`, promises, closures, `this`, `==` vs `===`.
- Box model, flexbox, grid, responsive design with media queries.
- Accessibility basics: semantic tags, labels, alt text, keyboard navigation.
- Performance: minify, cache static files with long `Cache-Control`, lazy load images, avoid blocking scripts.

## 5. React/Angular awareness (for conversations)
- Single-page apps load once and call JSON APIs. Server-side rendering improves first load and SEO.
- Components, props and state, a unidirectional data flow, and virtual DOM diffing (React).
- Backend implications: stable API contracts, pagination, good error formats ([API design](07-rest-api/api-design-senior.md)), and WebSocket or SSE for live updates.

## 6. Questions you may get
- What happens when you type a URL and press Enter? (DNS, TCP, TLS, HTTP request, server, response, rendering.)
- What is a preflight request, and why did my `PUT` fail with a CORS error although the server works in Postman?
- How would you secure an SPA that calls your Spring API? (OAuth2 authorisation code with PKCE, short-lived access tokens, secure cookies, CSP.)
- How do you avoid double submit on a button? (Disable after click, idempotency key on the server.)
