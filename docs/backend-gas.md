# Backend on Google Apps Script + Google Sheets (FINAL architecture, owner-approved 2026-12-07)

Owner decisions: **GitHub Pages** hosts the website + admin portal (public repo, GitHub address for now, e.g.
`https://<user>.github.io/<repo>/`). The **backend is a Google Apps Script web app bound to the owner's Google Sheet**
"Yog Sakshi Website" (`1fqLmxQe4wbIJcfWIyHixIZ_g4PTgB4w8r2KYO4TfHSQ`, currently empty). The Express server in `server/`
is retired (delete it). `docs/architecture.md` §4 (REST contract: paths, request/response shapes, error codes, business
rules) and `shared/types.ts` remain the source of truth for **what** each endpoint does; this file defines **how** it is
transported and what changes on Apps Script.

The owner is non-technical: she will paste ONE file (`Code.gs`) into Extensions → Apps Script, set Script Properties,
run `setup()` once, and Deploy → Web app. Everything must work from that.

## 1. Transport contract (client ⇄ Apps Script)

Apps Script web apps cannot read request headers, cannot set HTTP status codes, and do not answer CORS preflight.
So:

- **Base URL** = the web app `/exec` URL (runtime config, see §6). Local dev: `http://localhost:5000/exec`.
- **Public GET reads** (no auth): `GET {base}?path=<encodeURIComponent(path + query)>` e.g. `?path=%2Fsite-content`,
  `?path=%2Fblog%2F69fd…`. Simple CORS request, cacheable.
- **Everything else** (all writes, all admin calls incl. admin reads, payments, bookings):
  `POST {base}` with header `Content-Type: text/plain;charset=utf-8` (a "simple" request → no preflight) and body
  `JSON.stringify({ method, path, query?, body?, token? })`. `token` = admin session token (never a header).
- **Response envelope** (always HTTP 200 from Google):
  - success `{"ok":true,"status":200|201,"data":<payload exactly as architecture.md §4 response>}`
  - error `{"ok":false,"status":400|401|403|404|409|429|500|502|503,"error":"<human message>","code":"<ErrorCode>","details":<optional>}`
  The client maps `ok:false` to the same `ApiError(status, code, message, details)` it already uses.
- **CSV export**: `POST path /bookings/export.csv` → `data: {filename, mimeType:"text/csv", content}` (UTF-8 BOM included);
  the client turns it into a Blob download.
- **Uploads** (admin): `POST path /uploads` body `{filename, mimeType, dataBase64}` (client downsizes images to ≤ 2000px,
  ≤ ~3 MB) → stored in a Drive folder "Yog Sakshi Website Uploads", shared "anyone with link can view" →
  `data: {url, fileId}` with `url = https://lh3.googleusercontent.com/d/<fileId>`.
- Unknown path → 404 `NOT_FOUND`. Wrong method → 405 `METHOD_NOT_ALLOWED`. Body > 10 MB → 413.

## 2. Storage (Sheets as DB)

One tab per collection, row 1 = headers (created by `setup()`), one row per record. Columns are plain values; nested
objects/arrays are stored as JSON strings in a single cell. Every record has `id`, `createdAt`, `updatedAt` (ISO UTC).
Keep the live ids for seeded testimonials/FAQs/blog (`/blog/:id` links keep working).

Tabs: `Bookings`, `Orders` (pending/paid Razorpay orders), `Enquiries`, `Testimonials`, `Faqs`, `Blog`, `Instagram`,
`Coupons`, `Schedule` (one row per batch + `days`), `Pricing` (plans), `Offers`, `PageContent` (page, json),
`Settings` (key/value: popup banner, contact, socials, heroes, bonuses, galleries…), `ContentHistory`, `Admins`?
(not needed — admin creds live in Script Properties), `Log` (errors / audit, capped).

Rules:
- **All writes** inside `LockService.getScriptLock()` (`waitLock` ≤ 25 s → on timeout 503 `BUSY`, "Please try again").
- **Reads** go through a CacheService layer (per-collection JSON, chunked because a cache value is max 100 KB, TTL
  ≤ 6 h for public content, invalidated on every write to that collection). Public `GET`s should be served from cache in
  well under 1 s.
- Header-mapped access: never rely on column positions; read the header row and map by name; tolerate the owner
  re-ordering columns or adding her own extra columns (preserve them on update).
- Owner may hand-edit rows in the Sheet. Cache must not hide hand edits forever: TTL ≤ 10 min for public collections,
  plus an admin "Refresh cache" action and an `onEdit`-safe approach (an installable trigger is optional, don't require it).
- Bad/blank rows the owner adds must be skipped gracefully, never crash an endpoint.

## 3. Auth (admin)

Script Properties: `ADMIN_EMAIL`, `ADMIN_PASSWORD` (set by the owner). `POST /auth/login` compares (constant-time),
then issues a random token (`Utilities.getUuid()` ×2) stored in CacheService with TTL 6 h (max allowed) →
`LoginResponse {token, expiresAt, admin:{email}}`. Every admin route requires `token`. Failed logins: rate limit
(CacheService counter) 10 per 15 min per email → 429. `POST /auth/logout` deletes the token.

`POST /auth/portal {portalToken}` (single sign-on from the studio portal, where the website admin now lives): asks the
portal's Apps Script (optional Script Property `PORTAL_API_URL`, default = the URL in the portal's `config.js`) with
`UrlFetchApp` `{fn:'apiInit', args:[portalToken]}`; portal role `Admin` → the same session as `/auth/login`. 401 ended
portal session, 403 other role, 502 portal unreachable / unexpected reply, 429 after 10 failures per token (60 overall)
per 15 min; a checked token is cached 5 min. Details: `docs/portal-integration.md` §3.

## 4. Payments (Razorpay via UrlFetchApp)

Script Properties: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`. Mode:
- keys present → `live`/`test` according to key prefix (`rzp_live_` / `rzp_test_`).
- keys absent → **payments disabled**: create-order returns 503 `PAYMENTS_DISABLED` "Online payments are being set up.
  Please message us on WhatsApp to book." — UNLESS Script Property `ALLOW_MOCK_PAYMENTS=true` (testing only), which
  enables the dev mock mode from architecture.md §7.1. Never silently accept unpaid bookings.
- create-order: amount ALWAYS computed server-side from the Pricing/Offers/Coupons tabs; `POST
  https://api.razorpay.com/v1/orders` (Basic auth) with `receipt`, `notes` (plan, coupon); store in `Orders`.
- bookings: verify `HMAC_SHA256(order_id + "|" + payment_id, KEY_SECRET)` (Utilities.computeHmacSha256Signature → hex)
  AND fetch `GET /v1/payments/{id}` to confirm `order_id` matches, `amount` matches, status `captured` or `authorized`
  (if `authorized`, capture it via `POST /v1/payments/{id}/capture`). Idempotent on payment id (duplicate → 200 +
  `duplicate:true`). Coupon `usedCount` increments only after verification, under the lock.
- Webhook replacement: Apps Script cannot read the `X-Razorpay-Signature` header, so instead a **time-driven trigger
  `reconcilePayments()` every 10 min** (installed by `setup()`) checks `Orders` still `created` in the last 48 h via
  `GET /v1/orders/{id}/payments`; a captured payment without a booking → creates the booking from the stored intake
  (intake is saved on the order at create-order time) and flags `source: "reconcile"`. Admin summary shows
  `paidWithoutBooking`.
- Network errors to Razorpay: retry with backoff (3 tries); then 502 `PAYMENT_PROVIDER_ERROR`.

## 5. Email

`MailApp` (100/day on a free Google account): booking confirmation to the client + notification to
`STUDIO_NOTIFY_EMAIL` (Script Property, default = the sheet owner's email); enquiry notification to the studio.
Optional Brevo when `BREVO_API_KEY` is set. Email failures are logged, never fail the booking.

## 6. Frontend runtime config & resilience

- `client/public/config.js` → `window.__YS_CONFIG__ = { apiUrl: "" }`, loaded before the app (not bundled, so the owner
  can paste her Apps Script URL in GitHub's web editor and the site redeploys).
- If `apiUrl` is empty or the backend is unreachable / slow (> 8 s): public pages fall back to the bundled live content
  (`research/seed-data.json`) so the site never shows a broken page; checkout shows a friendly
  "Booking is temporarily unavailable — please WhatsApp +91 78937 51525" state instead of failing silently; admin shows
  a clear "Backend not reachable" banner.
- Client retries idempotent GETs (2 retries, backoff) and NEVER auto-retries create-order / bookings (the booking flow
  already has its explicit retry-confirmation panel).

## 7. Limits to respect (free Google account)

~20,000 UrlFetch calls/day, 30 simultaneous executions, 6 min per execution, 100 emails/day, cache value 100 KB,
property value 9 KB, Sheet 10 M cells. Design for: hundreds of bookings/day, bursts of ~30 concurrent requests.

## 8. Client implementation notes (Platform dev, 2026-12-07) — what the backend must match

Implemented in `client/src/lib/api.ts` + `client/src/config.ts` (details: `docs/architecture.md` §1).
- **Public GET**: `GET {apiUrl}?path=<encodeURIComponent(path + "?" + query)>`, no headers, `credentials: omit`, redirects
  followed (script.google.com → googleusercontent.com). Only calls with `method GET` and no admin token use this.
- **POST envelope**: `{"method":"GET|POST|PUT|PATCH|DELETE","path":"/bookings","query":{"page":"1"},"body":{…},"token":"…"}`.
  `query` values are always **strings**, empty/null values omitted, key absent when empty. **Admin reads arrive as POST with
  `method:"GET"`** (e.g. `GET /bookings/export.csv`, `GET /auth/me`, `GET /testimonials?includeRemoved=true`) — route by the
  envelope's `method`, not the HTTP verb.
- **Envelope parsing**: anything that is not JSON with a boolean `ok` (Apps Script error page, Google sign-in page) →
  `ApiError(502, code "BAD_RESPONSE")`. `ok:false` without `status` → 500. A `401` on an admin call clears the token and
  fires `ys:admin-unauthorized` (admin returns to login).
- **Codes the client acts on**: `PAYMENTS_DISABLED` (checkout shows the WhatsApp notice), `PRICE_CHANGED`, `COUPON_INVALID`,
  `AMOUNT_TOO_LOW`, `VALIDATION` (+ `details: [{path,message}]` for field errors), `RATE_LIMITED` (429), `UNAUTHORIZED`.
  `BUSY` (503) is shown as the message; reads are retried, writes are not.
- **`GET /health`** → `{ok:true, …HealthResponse}` (`ok:false` → admin banner shows "reporting a problem"). Used by
  `getBackendStatus()` for the admin "Backend not reachable" banner; must be fast and must not need the lock.
- **Uploads**: `POST /uploads` body `{filename, mimeType, dataBase64, folder?}` (`folder` ∈ `UPLOAD_FOLDERS`, optional;
  images already ≤ 2000 px and ≤ 3 MB, WebP or JPEG; GIF/SVG passed through unchanged). Return `{url, fileId}`
  (`publicId`, `bytes`, `width`, `height` optional — the client fills them in).
- **CSV**: `data: {filename, mimeType:"text/csv", content}` (string incl. BOM). `apiDownload()` saves it as a file.
- **Fallback while you build**: until `apiUrl` is set, every public read is served from `research/seed-data.json`; once set,
  public reads that fail (network, > 8 s, 5xx) still fall back per request, so seed the Sheet with the same live ids.
- **(2026-12-08)** create-order / create-agreed-order send optional `intake` (= the later /bookings body minus
  `razorpay_*`, incl. `plan`/`couponCode`; types `CreateOrderRequestWithIntake`, `OrderIntake`). Checkout reads
  `GET /payment/config` on load: `mode:"disabled"` / `enabled:false` → WhatsApp notice up-front, no order, no Razorpay
  script. Public calls show friendly text for `BUSY`, `SETUP_REQUIRED`, `PAYLOAD_TOO_LARGE` (admin calls keep server text).
  Mock coupons (`client/vite/mockRoutes.ts`, TEST10) floor percent discounts to the paisa like the backend.
