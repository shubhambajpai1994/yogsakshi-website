# Yog Sakshi Studio: Architecture & Contracts

Owner: **Team Lead**. This document is the contract between the backend dev, public-frontend dev and admin-frontend dev.
Sources of truth: `docs/research.md` (content, routes, owner decisions), `research/seed-data.json` (exact live data),
`research/cms-schema.json` + `shared/cms.ts` (editable copy), `docs/design-spec.md` + `docs/_spec/*` (visuals, written by designers).
Wire types live in **`shared/types.ts`**. If this doc and `shared/types.ts` disagree, the types win; tell the Team Lead.

---

## 1. Run / scripts

> **2026-12-07 (Platform dev): Express/Mongo retired.** Hosting = GitHub Pages (static site + admin portal), backend =
> Google Apps Script web app on the owner's Google Sheet (`backend-gas/`). Transport, storage and resilience rules:
> **`docs/backend-gas.md`** (FINAL). This file stays the source of truth for *what* each endpoint does (§4, §6, §7).

| Command (repo root) | What it does |
|---|---|
| `npm install && npm run dev` | `concurrently`: backend-gas dev server (`npm run dev -w backend-gas`, :5000, path `/exec`) + client (Vite, :5173). Vite proxies `/exec` → :5000 and the client uses `VITE_API_URL=/exec` (dev default). |
| `npm run dev:frontend` | client only; `client/vite/mockApi.ts` answers `/exec` with the Apps Script envelope protocol from `research/seed-data.json` (mock payments, coupon `TEST10`). |
| `npm run build` | typecheck + `vite build`, base `/` → `client/dist` (custom domain) |
| `npm run build:pages` | typecheck + `PAGES=1 vite build`, base `PAGES_BASE` (default `/<repo>/`, i.e. `/yogsakshi-website/`) → `client/dist` |
| `npm run build:demo` | `VITE_DEMO=1 vite build`, base `./` → `client/dist-demo` (static preview; API answered in-browser by `src/demo/demoTransport.ts`) |
| `npm run typecheck` / `npm test` | all workspaces (`--if-present`); `npm test` = backend-gas tests |
| `npm run fetch-assets` | download `/images/*`, fonts, favicons listed in `scripts/asset-manifest.json` into `client/public/` |
| `npm run sync-portal` | re-pull the studio team portal (github.com/queriesyogsakshi-oss/yogsakshi-portal) byte-for-byte into `client/portal-upstream/` and check the website add-on patch (fails loudly if an anchor moved); `-- --check` compares, `-- --verify-dist` checks that a build's `dist/portal/` = upstream + add-on |

- **Runtime config**: `client/public/config.js` → `window.__YS_CONFIG__ = { apiUrl, whatsapp }`, loaded by a plain
  `<script src="%BASE_URL%config.js?v=<build id>">` before the bundle; read by `client/src/config.ts`
  (`VITE_API_URL` overrides it in dev). The owner pastes the Apps Script `/exec` URL there via GitHub's web editor.
- **Transport**: `client/src/lib/api.ts` (`apiFetch` keeps its signature; see backend-gas.md §1): public GET →
  `GET {apiUrl}?path=…`; everything else and every `auth` call → `POST` `text/plain` JSON `{method,path,query,body,token}`;
  envelope unwrapped to `data` or `ApiError(status, {error, code, details})`. Unreachable/timeout/not configured →
  `NetworkError` (a `TypeError` subclass, `kind: 'not-configured'|'offline'|'timeout'`). Timeouts: public GET 8 s, others
  30 s, uploads 90 s. Idempotent GETs retry twice (0.6 s, 1.8 s) on network errors/5xx; writes never auto-retry.
  Admin helpers: `apiDownload(path, query)` (CSV envelope → download), `apiUpload(file, {folder})` (downscale ≤ 2000 px,
  ≤ 3 MB WebP/JPEG → base64 → `POST /uploads`, returns `{url, fileId, publicId, bytes, width, height}`),
  `getBackendStatus()` / `useBackendStatus()` (health check for the admin banner), `isBookingUnavailable(e)`.
  A `FormData` body with `file` is converted to `apiUpload` automatically (legacy `adminApi.uploads.image`).
- **Fallback**: public GETs with bundled data (`/site-content`, `/pricing`, `/class-schedule/group`, `/testimonials`,
  `/faqs`, `/blog`, `/blog/:id`, `/instagram/feed`, `/popup-banner`) fall back to `research/seed-data.json`
  (`client/src/lib/fallbackData.ts`, lazy chunk) when the backend is not configured, unreachable, > 8 s or 5xx; after a
  network failure public reads go straight to the fallback for 60 s. Checkout shows an inline WhatsApp notice on
  `PAYMENTS_DISABLED` / network failure / missing apiUrl.
- **Sub-path deploys**: `BrowserRouter basename` = Vite base; `asset()` prefixes the base; `client/src/lib/basePath.ts`
  rewrites remaining root-relative `src`/`srcset`/`style url()`/`<a href>` at runtime; CSS `url(/…)` is rewritten at build
  (`client/vite/staticSite.ts`). For new code: prefer `asset()` for files and `<Link>`/`navigate()` for pages; use
  `withBase(path)` from `@/config` for plain `href`/`window.open`/iframes.
- **Static SEO** (`client/vite/staticSite.ts`, non-demo builds): per-route `…/index.html` copies with title/description/
  canonical/og/robots from `shared/seo.ts` (origin = `SITE_URL`, default `https://<owner>.github.io/<repo>` on Pages
  builds), `blog/<seed id>/index.html`, `404.html` (SPA deep links, noindex), `.nojekyll`, `robots.txt`, `sitemap.xml`.
- `client/vite/liveAssetFallback.ts` (dev/preview only): a GET for `/images/*`, `/Edensor-FREE.otf`, or `/favicon*` with no file in `client/public` gets a 302 to `https://yogsakshi.com<same path>`. Production builds ship only what is in `client/public`, so every referenced asset must be there.
- CI/CD: `.github/workflows/deploy.yml` (push to `main` + manual: `npm ci` → typecheck → tests → `build:pages` →
  `actions/upload-pages-artifact` + `actions/deploy-pages`; repo variables `PAGES_BASE`, `SITE_URL` optional) and
  `.github/workflows/ci.yml` (PRs: typecheck, tests, all three builds).

## 2. Folder structure

```
yogsakshi/
├─ package.json            workspaces [client, backend-gas]; root scripts
├─ .github/workflows/      deploy.yml (GitHub Pages), ci.yml (PR checks)
├─ shared/                 imported by the client as @shared/*  (Team Lead)
│  ├─ types.ts             every API request/response/model type + small const arrays
│  ├─ seo.ts               route → title/description/canonical/robots (client SeoHead + build-time pre-render)
│  └─ cms.ts               CMS schema accessors + override resolution (reads research/cms-schema.json)
├─ research/               seed-data.json (also the offline fallback), cms-schema.json
├─ docs/                   research.md, architecture.md, backend-gas.md, design-spec.md, _spec/*
├─ scripts/                fetch-assets.mjs, asset-manifest.json (designers)
├─ backend-gas/            Google Apps Script backend (Backend dev): src/*.js → Code.gs, dev/server.mjs (:5000 /exec), tests
└─ client/                 Vite (rolldown-vite 7.3) + React 19.2.3 + React Router 7.12 + TS + Tailwind 4.1.18
   ├─ index.html           loads %BASE_URL%config.js before the bundle
   ├─ vite.config.ts       base per mode, aliases @ → src, @shared → ../shared, /exec proxy, plugins below
   ├─ vite/                liveAssetFallback.ts, mockApi.ts (+ mockRoutes.ts), staticSite.ts (Pages/SEO build steps),
   │                       portal.ts (serves / builds <base>portal/ = portal-upstream + portal-addon)
   ├─ public/              config.js (runtime config), static assets (images, Edensor-FREE.otf, favicons)
   ├─ portal-upstream/     studio team portal, byte-for-byte copy of its repo (`npm run sync-portal`; never edited here)
   ├─ portal-addon/        website.js (Website tabs + single sign-on inside the portal), compose.mjs (3-hook patch), tests
   └─ src/
      ├─ main.tsx, App.tsx (route table, all pages lazy), config.ts (runtime config), index.css
      ├─ lib/              api.ts (transport + public fetchers), adminApi.ts, fallbackData.ts, basePath.ts, asset.ts, format.ts
      ├─ hooks/            useSiteContent.tsx (useText/useSection/useImage/useOffer), useApi.ts
      ├─ components/       layout/ (Layout, ScrollManager), shared sections, PageLoader; admin/ (admin-only)
      ├─ demo/             static preview build only (installDemo, DemoLinkInterceptor, demoTransport)
      └─ pages/public/*.tsx, pages/admin/*.tsx
```

## 3. File ownership

| Area | Owner | Notes |
|---|---|---|
| `backend-gas/**` | **Backend dev** | Apps Script source, dev server, tests (see docs/backend-gas.md). |
| `client/src/lib/api.ts` (transport), `client/src/config.ts`, `lib/fallbackData.ts`, `lib/basePath.ts`, `client/src/main.tsx`, `client/vite/**`, `client/vite.config.ts`, `client/index.html`, `client/public/config.js`, `client/src/demo/**`, root `package.json`, `.github/**`, `README.md` | **Platform dev** | |
| `client/src/pages/public/**`, `client/src/components/**` (except `components/admin/**`), `client/src/hooks/**`, `client/src/lib/api.ts`, `lib/asset.ts`, `lib/format.ts` + any new public lib (e.g. `lib/razorpay.ts`, `lib/shareLinks.ts`), `client/src/index.css`, `client/public/**` | **Public-frontend dev** | `apiFetch`/`ApiError` behaviour changes: tell admin dev. |
| `client/src/pages/admin/**`, `client/src/components/admin/**`, `client/src/lib/adminApi.ts` | **Admin-frontend dev** | may import public components, hooks, and `lib/format`/`lib/asset` read-only. |
| `shared/**`, `client/src/App.tsx` (route table), `vite.config.ts`, `client/src/index.css` (@theme), `shared/seo.ts`, `client/src/components/SeoHead.tsx`, root `package.json`, `.env.example`, `docs/architecture.md` | **Team Lead** | devs may only **append** types at the end of `shared/types.ts` (section "Appended by devs", with role + date). Need a change? Ask. |
| `docs/design-spec.md`, `docs/_spec/*`, `scripts/asset-manifest.json` | Designers | read-only for devs |

Adding an npm dependency: in your own workspace only (`npm i x -w server|client`), and mention it in your hand-off.

## 4. REST contract

> Transport on Apps Script: see `docs/backend-gas.md` §1 (paths below are the `path` of the envelope; there is no `/api` prefix,
> no headers, no HTTP status codes: the status lives in the envelope; admin token = `token` in the POST body; uploads =
> base64 JSON `POST /uploads`; CSV = `{filename,mimeType,content}`). Mongo-specific notes (ObjectId, E11000, multer,
> Cloudinary, webhook) are superseded by backend-gas.md.

Base `/api` (historical). JSON in/out (`Content-Type: application/json`) except uploads (multipart) and CSV.
**Auth "admin"** = `Authorization: Bearer <JWT>`; missing/invalid → `401 {"error":"Admin authentication required","code":"UNAUTHORIZED"}`.
**Errors**: always `ApiErrorBody = {error: string, code?: ApiErrorCode, details?: unknown}`. Validation errors from zod → `400 {code:'VALIDATION', details: ValidationIssue[]}` automatically (throw the `ZodError`, or `schema.parse()` inside a handler). Unknown id / bad ObjectId → `404 NOT_FOUND`. Duplicate key → `409`. DB down → `503 DB_UNAVAILABLE`. Rate-limited → `429 RATE_LIMITED`. Every route not yet implemented → `501 NOT_IMPLEMENTED`.
Express 5 forwards rejected promises to the error handler, so `async` handlers need no wrapper. Throw `HttpError(status, message, code, details)` from `server/src/lib/httpError.ts`.

### 4.1 Public reads

| Method & path | Auth | Response (200) | Notes |
|---|---|---|---|
| GET `/health` | none | `HealthResponse` | always 200; inspect `ok` |
| GET `/site-content` | none | `SiteContent` | `pricing` (plans + `now` formatted from paise), `pages.{home…terms}`, `site` (+`contact`), `heroes`, `offers` **only when an offer is live** (active && inside startsAt/endsAt). Missing page buckets → `{images:{},galleries:{},text:{}}`. |
| GET `/pricing` | none | `PricingListItem[]` | legacy `[{title, now, highlight}]` |
| GET `/class-schedule/group` | none | `ClassSchedule` | |
| GET `/testimonials` | none / admin | `Testimonial[]` | public: `removedAt === null`, sorted `order` asc then `createdAt` desc. `?includeRemoved=true` requires admin (401 otherwise) and returns all. |
| GET `/faqs` | none | `Faq[]` | sorted `order` asc |
| GET `/blog` | none | `BlogPost[]` | `createdAt` desc |
| GET `/blog/:id` | none | `BlogPost` | 404 `NOT_FOUND` |
| GET `/instagram/feed` | none | `InstagramPost[]` | `order` asc, max 6 (admin list is unlimited) |
| GET `/popup-banner` | none | `PopupBanner` | |
| GET `/payment/config` | none | `PaymentConfigResponse` | `{mode, keyId (''/placeholder in mock), agreedMinPaise: 199900}` |

### 4.2 Enquiries

| Method & path | Auth | Request | Response | Errors |
|---|---|---|---|---|
| POST `/enquiries` | none (5/10 min/IP) | `EnquiryRequest` | `201 EnquiryResponse {success:true, message}` | 400 VALIDATION (name 1–100, message 1–1000, ≥1 of phone/email, email format). Honeypot `website` non-empty → **200** same body, nothing stored. Side effect: notify email to `STUDIO_NOTIFY_EMAIL`. |
| GET `/enquiries` | admin | `EnquiryListQuery` | `Paginated<Enquiry>` (createdAt desc) | |
| PATCH `/enquiries/:id` | admin | `EnquiryUpdateRequest {status}` | `Enquiry` | 404 |
| DELETE `/enquiries/:id` | admin | none | `OkResponse` | 404 |

### 4.3 Payments & bookings

| Method & path | Auth | Request | Response | Errors |
|---|---|---|---|---|
| POST `/payment/check-coupon` | none | `CheckCouponRequest {code, plan}` | `CheckCouponResponse` (always 200; `valid:false` + `message` for unknown/inactive/not-started/expired/used-up/not-for-plan) | 400 VALIDATION on malformed body |
| POST `/payment/create-order` | none | `CreateOrderRequest {plan, expectedAmountPaise, couponCode?, expectedExtraMonths?}` | `201 CreateOrderResponse` | 400 VALIDATION; 400 `COUPON_INVALID` (with message); **409 `PRICE_CHANGED`** `details: PriceChangedDetails` when the computed amount or extra months ≠ expected (client: "Prices have been updated, please refresh the page"); 502 `PAYMENT_PROVIDER_ERROR` |
| POST `/payment/create-agreed-order` | none | `CreateAgreedOrderRequest {amountPaise}` | `201 CreateOrderResponse` (`extraMonths` = live offer's `agreedExtraMonths`) | 400 `AMOUNT_TOO_LOW` (< 199900) / VALIDATION (non-integer, > ₹10,00,000) ; 502 |
| POST `/bookings` | none | `VerifyBookingRequest` (intake + `plan`, `couponCode?`, razorpay fields) | `201 VerifyBookingResponse`; replay of a booked payment id → `200` same body + `duplicate:true` | 400 VALIDATION; 400 `SIGNATURE_INVALID`; 404 `ORDER_NOT_FOUND`; 409 `CONFLICT` (order/plan mismatch) |
| POST `/bookings/agreed` | none | `VerifyAgreedBookingRequest` | same as above | same |
| POST `/payment/webhook` | Razorpay signature | raw Razorpay event JSON | `200 WebhookResponse` | 400 `SIGNATURE_INVALID` |
| GET `/bookings` | admin | `BookingFilters` (query) | `BookingListResponse` (`stats` over the whole filter, not just the page) | |
| GET `/bookings/export.csv` | admin | `BookingFilters` | `text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="bookings-YYYY-MM-DD.csv"`, UTF-8 BOM, all matching rows, IST timestamps, amounts in rupees | |
| GET `/bookings/:id` | admin | none | `Booking` | 404 |

Rate limit: 30 POSTs / 15 min / IP on `/payment/*` and `/bookings*` (webhook exempt).

### 4.4 Admin auth & dashboard

| Method & path | Auth | Request | Response | Errors |
|---|---|---|---|---|
| POST `/auth/login` | none (10/15 min/IP) | `LoginRequest` | `LoginResponse {token, expiresAt, admin}` (JWT HS256, 7d, payload `{sub, email, role:'admin'}`) | 401 `UNAUTHORIZED` "Invalid email or password" (same message for both cases) |
| POST `/auth/portal` | none (10 failures/15 min per portal token, 60 overall) | `{portalToken}` (the studio portal's session token) | `LoginResponse` (same session as `/auth/login`; `admin.name` = studio user's name) | 400 `VALIDATION`; 401 `UNAUTHORIZED` portal session ended; 403 `FORBIDDEN` portal role ≠ Admin; 502 `PORTAL_UNREACHABLE`; 503 `SETUP_REQUIRED`; 429 `RATE_LIMITED`. Checks the token with the portal's Apps Script (`PORTAL_API_URL`, `{fn:'apiInit'}`); see docs/portal-integration.md §3 |
| GET `/auth/me` | admin | none | `MeResponse` | 401 |
| GET `/admin/summary` | admin | none | `AdminSummary` | |

### 4.5 Admin CRUD

Every write records a `ContentHistory` entry (§5) with `before`/`after` snapshots and the admin email.
`PUT …/reorder` body `ReorderRequest {ids}` sets `order = index`, returns `OkResponse`; unknown ids → 400.

| Resource | Endpoints (all admin unless noted) | Body type → response |
|---|---|---|
| Testimonials | POST `/testimonials`; PUT `/testimonials/reorder`; PUT `/testimonials/:id`; DELETE `/testimonials/:id` (**soft**: sets `removedAt`); POST `/testimonials/:id/restore` | `TestimonialInput` → `Testimonial` (201 on create); delete → `OkResponse`; restore → `Testimonial` |
| FAQs | POST `/faqs`; PUT `/faqs/reorder`; PUT `/faqs/:id`; DELETE `/faqs/:id` | `FaqInput` → `Faq` (new FAQ gets `order = max+1`) |
| Blog | POST `/blog`; PUT `/blog/:id`; DELETE `/blog/:id` | `BlogPostInput` → `BlogPost` (author default "Sakshi Dubey", category default "Meditation"). Delete also deletes its uploaded image (`imagePublicId`). |
| Instagram | GET `/instagram` (all, `order` asc); POST `/instagram`; PUT `/instagram/reorder`; PUT `/instagram/:id`; DELETE `/instagram/:id` | `InstagramPostInput` → `InstagramPost` (url must be `https://www.instagram.com/…`) |
| Coupons | GET `/coupons`; POST `/coupons`; PUT `/coupons/:id`; DELETE `/coupons/:id` | `CouponInput` → `Coupon`. Code normalised `trim().toUpperCase()`, `^[A-Z0-9_-]{3,30}$`, unique (409). percent 1–100; flat in paise > 0. `usedCount` is read-only. |
| Class schedule | PUT `/class-schedule/group` | `ClassSchedule` → `ClassSchedule` (1–8 batches, unique `time`) |
| Pricing (base plans) | GET `/pricing/config` → `PricingConfig`; PUT `/pricing` | `PricingConfigInput` → `PricingConfig` (exactly the 3 plan ids; amountPaise integer ≥ 100; `now` derived) |
| Pricing offer | GET `/pricing-offers`; PUT `/pricing-offers` | `PricingOffer` → `PricingOffer` (always 3 plans in 1/3/6 order; extraMonths 0–12; endsAt > startsAt) |
| Page content | GET `/page-content/:page`; PUT `/page-content/:page` | `:page` ∈ `CONTENT_PAGE_KEYS` (else 404). GET → `PageContent` (`SiteSection` for `site`). PUT body `PageContentInput` = **full replace** of that bucket → same shape. Validation in §6. |
| Heroes | GET `/site-content/heroes` → `Heroes`; PUT `/site-content/heroes` | `HeroesInput` → `Heroes` (`classesSlides` 1–8; `custom` = image differs from built-in default) |
| Popup banner | PUT `/popup-banner` | `PopupBanner` → `PopupBanner` (enabled requires desktopImage) |
| Content history | GET `/content-history` (`ContentHistoryQuery`) → `Paginated<ContentHistoryEntry>` (createdAt desc); GET `/content-history/:id` → `ContentHistoryEntry`; POST `/content-history/:id/restore` → `OkResponse` (re-applies `before`, itself logged as `restore`) | |
| Uploads | POST `/uploads/image` multipart `file` (jpeg/png/webp/gif/avif/svg… images, ≤ 8 MB; `svg` only if sanitised or rejected) + `folder` ∈ `UPLOAD_FOLDERS` → `201 UploadResponse`; DELETE `/uploads/image` `DeleteUploadRequest {publicId}` → `OkResponse` | `CLOUDINARY_URL` set → Cloudinary folder `yogsakshi/<folder>`, `publicId` = Cloudinary id. Else → `server/uploads/<folder>/<timestamp>-<slug>.<ext>`, url `/uploads/<folder>/<file>`, `publicId` = `local:<folder>/<file>` (delete must stay inside `server/uploads`). |

Video gallery (`/admin/video-gallery`) has no dedicated endpoint: it edits `site.galleries.videos` (`GalleryItem[]` with `type:'video'`, `poster`) through PUT `/page-content/site`. Other galleries use the same mechanism (e.g. `about.galleries.carousel`, see `docs/_spec/03-about.md`).

## 5. Mongo models (historical — superseded by Sheets tabs, docs/backend-gas.md §2; field lists still describe the records)

All schemas use `{ timestamps: true }`, output with `toJSON({ versionKey:false })`, and `_id` serialised as a string. Mongoose `strict` is on.

| Model / collection | Fields | Indexes |
|---|---|---|
| `AdminUser` | email (lowercase, unique), passwordHash (bcrypt 12), name ("Sakshi"), role 'admin', lastLoginAt | `email` unique |
| `Settings` (singleton, `key:'main'`) | pricing `PricingConfigInput` (no `now`), pricingOffer `PricingOffer`, schedule `ClassSchedule`, popupBanner `PopupBanner`, heroes `Heroes`, contact `ContactInfo`, seededAt, seedVersion | `key` unique |
| `PageContent` | page (`ContentPageKey`, unique), images (Map/Mixed), galleries (Mixed), text (Mixed), offerText (Mixed) | `page` unique |
| `Testimonial` | author, city, text, image, imagePublicId, order, removedAt (Date \| null), sourceKey | `{removedAt:1, order:1}` |
| `Faq` | question, answer, order | `order` |
| `BlogPost` | title, author, category, excerpt, content, image, imagePublicId (createdAt settable for seed/admin) | `createdAt:-1` |
| `InstagramPost` | url, image, alt, order, sourceId (live id, e.g. "18135060913781646") | `order` |
| `Enquiry` | name, phone, email, message, status (`ENQUIRY_STATUSES`, default 'new'), ip, userAgent | `{status:1, createdAt:-1}` |
| `Coupon` | code (uppercase, unique), type, value, appliesTo[], active, startsAt, expiresAt, maxUses, usedCount (default 0) | `code` unique |
| `PaymentOrder` | razorpayOrderId (unique), receipt (unique), kind ('plan'\|'agreed'), plan, planTitle, months, extraMonths, couponCode, basePaise, discountPaise, amountPaise, currency, status ('created'\|'paid'\|'booked'\|'failed'), razorpayPaymentId, paidAt, webhookEventIds[], mock | `razorpayOrderId` unique; `razorpayPaymentId` unique sparse; `{status:1, createdAt:-1}` |
| `Booking` | `Booking` type fields (intake + kind, plan, planTitle, months, extraMonths, couponCode, basePaise, discountPaise, amountPaise, currency, receipt, razorpayOrderId, razorpayPaymentId, status, emailStatus, mock) | `razorpayPaymentId` **unique** (idempotency); `razorpayOrderId` unique; `receipt` unique; `createdAt:-1`; `{plan:1, createdAt:-1}`; `batch`; `email` |
| `ContentHistory` | entity, entityId, action, summary, before, after, adminEmail | `{entity:1, entityId:1, createdAt:-1}`; TTL optional (keep forever by default) |

Seed ids: keep the live `_id`s for testimonials, FAQs and blog posts (valid ObjectIds; blog URLs `/blog/:id` must keep working). Instagram live ids are not ObjectIds, so store them in `sourceId` and let Mongo generate `_id`.

## 6. CMS / page-content rules (aligned with `research/cms-schema.json` + `shared/cms.ts`)

- Schema: 49 sections across `home, about, classes, checkout, contact, faq, blog, terms, site`. Types: `fields` (`[id,label,charLimit,required,flags]`), `cards`, `story`, `facts`, `list`, `sections` (terms). Every section has a verbatim `default` (exact live copy).
- **Storage holds overrides only.** Seed writes empty `text:{}` for every page, so the defaults come from the schema at render time. Never copy the defaults into the DB.
- Resolution (client, via `useText/useSection` → `resolveCmsField/resolveCmsSection`): offer-time text (field flagged `offer`, offer live, non-blank) > admin override (non-blank) > schema default. Structured sections are replaced whole.
- PUT `/page-content/:page` validation (server, using `findCmsSection`): unknown section id or field id → 400; `fields` values are strings ≤ `charLimit`, and a `required` field may be omitted (= default) but not set to blank. Structured values must match the type shape and respect `limits` (item counts / char limits; `null` = not used). `offerText` is only allowed for offer-flagged fields. `images` values are site paths, `/uploads/…` or `https://` URLs. `contact` is only accepted for `site`.
- `**bold**` / `*italic*` marks are allowed only in fields flagged `marks`; the client renders them with `RenderMarks` (never `dangerouslySetInnerHTML`).
- Copy that is not in the schema is hard-coded **verbatim** in components (owner decision: keep the live copy word for word, including "students" and the stats).

## 7. Payment sequence

```
Client (Checkout)                    Server                                   Razorpay
 ├ GET /site-content (prices, offer)
 ├ [coupon] POST /payment/check-coupon → {valid, discountPaise, finalPaise}
 ├ POST /payment/create-order {plan, expectedAmountPaise, couponCode?, expectedExtraMonths?}
 │                                    ├ price = Settings.pricing.plans[plan].amountPaise
 │                                    ├ offer live? extraMonths = offer.plans[plan].extraMonths (price unchanged)
 │                                    ├ coupon? validate (active, window, maxUses > usedCount, appliesTo) → discount
 │                                    │    percent: floor(price*value/100); flat: min(value, price-100)
 │                                    ├ amount = price − discount (≥ ₹1) ; compare with expected* → 409 PRICE_CHANGED
 │                                    ├ receipt "YS-YYYYMMDD-XXXXXX" (IST date, 6 random A-Z0-9)
 │                                    ├ mode mock → id "order_mock_<hex>" ; else razorpay.orders.create ─────► order_…
 │                                    ├ save PaymentOrder{status:'created', amount, plan, coupon, extraMonths, …}
 │                                    └ 201 {id, amount, currency, keyId, receipt, mock, [mockPaymentId, mockSignature]}
 ├ mock? → "Test payment (dev mode)" dialog ; else load checkout.js and open Razorpay (order_id, prefill, theme #3E4939)
 ├ handler → POST /bookings {...intake, plan, couponCode?, razorpay_order_id, razorpay_payment_id, razorpay_signature}
 │                                    ├ zod-validate intake
 │                                    ├ HMAC-SHA256(order_id|payment_id, KEY_SECRET) == signature (timingSafeEqual) else 400 SIGNATURE_INVALID
 │                                    ├ Booking exists with this payment id? → 200 same receipt, duplicate:true
 │                                    ├ PaymentOrder by order id (404 ORDER_NOT_FOUND); its kind/plan must match body
 │                                    ├ create Booking with AMOUNTS FROM PaymentOrder (never from the body)
 │                                    │    E11000 on payment id → re-read and return duplicate (race-safe)
 │                                    ├ PaymentOrder.status='booked'; coupon usedCount += 1 (atomic $inc, once per order,
 │                                    │    only now = after verified payment; skip when the webhook already counted it)
 │                                    ├ send confirmation email to client + notification to studio (failures don't fail the request; emailStatus)
 │                                    └ 201 {success, receipt, bookingId, amountPaise, paymentId}
 └ success card (amount, payment id, receipt). On network/5xx after payment: retry panel re-POSTs the SAME body (idempotent).

Razorpay ──► POST /payment/webhook (X-Razorpay-Signature = HMAC-SHA256(rawBody, WEBHOOK_SECRET))
                                      ├ verify with req.rawBody (timingSafeEqual) else 400
                                      ├ events payment.captured / order.paid → PaymentOrder.status 'paid' (if 'created'),
                                      │    store payment id, paidAt; increment coupon once (flag on order); dedupe by event id
                                      └ 200 {ok, handled}. Orders 'paid' without a Booking are listed for the admin
                                         (`AdminSummary.paidWithoutBooking`, dashboard "paid, details missing") as the safety net when the browser closed.
```

Rules: money is integer paise end-to-end, prices come only from the DB, the client's `expected*` values are just a staleness check, and secrets never reach the client.
Agreed amount: `create-agreed-order {amountPaise}` (≥ 199900, integer, whole rupees from the UI); no coupon; `extraMonths = offer.agreedExtraMonths` if an offer is live; Booking `kind:'agreed'`, `plan:null`, planTitle "Agreed amount".

### 7.1 Dev mock payment mode
- `config.razorpay.mode` is `'mock'` when `RAZORPAY_MOCK=true`, or when it is `auto` (default) and the key id/secret are placeholders (`rzp_test_xxxxxxxxxxxx`, blank, or all-x). Real `rzp_test_…`/`rzp_live_…` keys disable it automatically. `RAZORPAY_MOCK=false` never mocks. `GET /api/health` and `/api/payment/config` report the mode.
- create-order in mock mode: no Razorpay call; `id = "order_mock_" + 14 hex`, `mockPaymentId = "pay_mock_" + 14 hex`, `mockSignature = HMAC-SHA256(id + "|" + mockPaymentId, RAZORPAY_KEY_SECRET)`, so `/api/bookings` runs the **same** verification code path. Booking/PaymentOrder get `mock:true`. The admin bookings list hides mock rows unless `includeMock=true` and shows a "TEST" badge.
- The server rejects `order_mock_` ids when the mode is not `mock` (400 SIGNATURE_INVALID).
- Client: if `res.mock`, do **not** load checkout.js. Show a modal titled **"Test payment (dev mode)"** with the amount, the plan and the text "No real payment will be taken. Razorpay keys are not configured." with buttons "Simulate successful payment" and "Cancel", then post `{razorpay_order_id: res.id, razorpay_payment_id: res.mockPaymentId, razorpay_signature: res.mockSignature}`.

## 8. Email
`server/src/services/email.ts` → `sendEmail({to, subject, html, text})`. With `BREVO_API_KEY`: POST `https://api.brevo.com/v3/smtp/email` (global `fetch`, header `api-key`), sender `BREVO_SENDER_EMAIL`/"Yog Sakshi Studio". Without it, log the full email to the console as `[email:console] …` and return `'console'`. Emails: booking confirmation (client), new booking (studio), new enquiry (studio). Never throw out of a request because email failed; record `emailStatus`.

## 9. Conventions
- **Validation**: zod (v4) on every request body/query on the server (`schema.parse(req.body)`); share const arrays from `shared/types.ts` (`PLAN_IDS`, `GENDERS`, `METABOLIC_OPTIONS`, …). Client forms validate the same rules for UX, but the server is authoritative.
- **Errors**: `{error}` (+`code`, `details`), user-presentable English messages. Client: `ApiError` (`status`, `code`, `details`) and `errorMessage(e)`.
- **Money**: integer paise everywhere (`…Paise`). Display with `formatPaise`; UI rupee input → `rupeesToPaise`.
- **Time**: store UTC Dates; business dates (joining date, booking filters `from/to`, receipt date, CSV) are **IST** (`Asia/Kolkata`); batch times are IST labels ("6:00 AM"). `todayIST()` for `min` on the date input.
- **Data fetching (client)**: **no React Query.** Global content via `useSiteContent()` (`useText/useSection/useImage/useOffer`); per-page data via `useApi(fetcher, deps)` (`client/src/hooks/useApi.ts`); mutations call `api.*` / `adminApi.*` directly in handlers, then `reload()`/`setData()`. Admin pages that change site content call `useSiteContent().refresh()` afterwards.
- **Routing**: route table in `App.tsx` (Team Lead). Every page is `React.lazy`. Import from `react-router` (v7), not `react-router-dom`. SEO exactly like live (no react-helmet): `shared/seo.ts` holds the route→title/description/canonical/robots map; the build writes per-route HTML with canonical/og/robots tags (`client/vite/staticSite.ts`, no server); client `<SeoHead/>` sets `document.title` + meta description on navigation; pages that need their own title call `useDocumentTitle(title)` from `@/components/SeoHead`. Unknown paths render an empty `<main>` (no 404 page, as on live); `/yoga/:slug` → `/classes`. Admin redirects as on live: `/admin/pages`, `/admin/hero-images` → `/admin/pages/home`; `/admin/instagram`, `/admin/video-gallery` → `/admin/testimonials` (those editors live inside the Pages and Testimonials screens).
- **Admin routes** (`/admin/*`, `AdminLayout`): `/admin` (dashboard), `/admin/bookings`, `/admin/leads`, `/admin/enquiries`,
  `/admin/testimonials`, `/admin/schedule`, `/admin/pricing`, `/admin/coupons`, `/admin/pages/:page`, `/admin/faqs`, `/admin/blog`,
  `/admin/popup-banner`, `/admin/guide`. The admin is shown **inside the studio portal** (`<base>portal/`, "Website" nav group,
  portal role Admin) as a same-origin frame in embed mode (`?embed=1`); opened directly, `/admin/<screen>` redirects to the
  matching portal tab, and `/admin?standalone=1` (and the demo build) shows the standalone admin. Modes, messages and single
  sign-on: `client/src/components/admin/portalBridge.ts`, `docs/portal-integration.md`. Look: the portal's design system
  (`client/src/components/admin/admin.css`, scoped to `<html data-admin-ui>`).
- **Imports**: `@/…` (client src) and `@shared/…`. The server uses relative imports plus `@shared/…`.
- **Express 5**: wildcard routes are `'/*splat'`, and `req.query` is read-only (parse it into a new object).
- **Styling**: Tailwind **v4.1.18** (CSS-first, `@import "tailwindcss"` + `@theme` in `client/src/index.css`, no tailwind.config). Copy the live arbitrary-value class strings verbatim from `docs/_spec/*` (they rely on v4 scales like `z-60`, `pt-45`, `wrap-anywhere`, `/8` opacity). Named colour tokens (`text-olive`, `bg-cream`…) exist for new/admin code only. `font-lato` is intentionally NOT defined (live parity: it renders the system font); real Lato is `font-family-lato`. Display font `font-family-edensor` = `"Edensor", serif`. Live CSS keyframes/`delay-*` classes are already in index.css; component-local `<style>` blocks (Authentic section, ContactSection) go inside those components as on live. Build output mirrors live chunking (rolldown-runtime, vendor-react, vendor-motion, vendor-icons).
- **Security**: helmet (CSP enabled when Express serves the built SPA and allows `checkout.razorpay.com` scripts + `api.razorpay.com` frames; COOP `same-origin-allow-popups`), CORS limited to `CLIENT_ORIGIN` in production, rate limits, bcrypt, JWT in `localStorage` (`ys_admin_token`), uploads type/size-checked, no secrets in client bundles.

## 10. Seeding
`bootstrapDatabase()` runs on every boot after connect; `npm run seed [-- --force]` runs `seedDatabase()`.
1. **Admin upsert**: `ADMIN_EMAIL`/`ADMIN_PASSWORD` (defaults `admin@yogsakshi.local` / `ChangeMe123!`). Create if missing. If the password in env changes, update the hash (compare first so you don't rehash on every boot).
2. **Auto-seed when empty** (no `Settings` doc): insert from `research/seed-data.json`: testimonials (all 23, keep `removedAt`/`createdAt`/`_id`), FAQs (13, `order` = index if missing), blog (keep `_id`, `createdAt`), Instagram (6, `sourceId`), `Settings` {pricing = `siteContent.pricing` minus `now`, schedule, popupBanner, heroes = `siteContent.heroes`, contact = `siteContent.site.contact`, pricingOffer = inactive default (3 plans, extraMonths 0, oldPricePaise null, empty strip)}, and `PageContent` for all 9 keys (`images:{}, galleries:{}, text:{}`; CMS defaults come from the schema, see §6). No coupons, bookings or enquiries.
3. Idempotent: upsert by `_id`/`sourceId`/`page`/`key`, so a re-run never duplicates. `--force` wipes and re-seeds **content** collections only (never AdminUser, Booking, PaymentOrder, Enquiry, ContentHistory). Set `Settings.seededAt` and `seedVersion: 1`.
