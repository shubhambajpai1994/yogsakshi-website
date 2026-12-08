# backend-gas: Google Apps Script backend

The website's backend runs as a Google Apps Script web app bound to the owner's Google Sheet
(Sheets as the database). Contract: `docs/backend-gas.md` (transport) + `docs/architecture.md` §4 (endpoints)
+ `shared/types.ts`. Owner installation guide: **[SETUP.md](SETUP.md)**.

## Layout

| Path | What |
|---|---|
| `src/00_config.js … 10_setup.js` | Apps Script source (plain V8 JS, no imports; internal names end with `_`) |
| `src/11_seed.js` | GENERATED from `research/seed-data.json` + `research/cms-schema.json` |
| `src/appsscript.json` | Manifest (Asia/Kolkata, V8, web app as owner, anyone) |
| `build.mjs` | Bundles everything → **`dist/Code.gs`** (committed; the owner pastes it) + `dist/appsscript.json` |
| `test/harness.mjs`, `test/lib/*` | Runs the real bundle in Node against an in-memory Google (Sheets, Cache, Properties, Lock, Mail, Drive, triggers, UrlFetch) and a fake Razorpay; worker pool for true concurrency |
| `test/*.test.mjs` | `node:test` suites |
| `dev/server.mjs` | Local `/exec` stand-in on port 5000, data persisted in `dev/.data/` |

## Commands

```bash
npm run build          # → dist/Code.gs (deterministic, fails on Node-only / non-V8 syntax or > 300 KB)
npm test               # unit + payments + admin + sheet tests
npm run test:stress    # 669 concurrent executions, 5,000-booking data set, fuzzing (prints a report)
npm run dev            # http://localhost:5000/exec  (PORT, ADMIN_EMAIL, ADMIN_PASSWORD, FAKE_RAZORPAY=1)
```

Dev server defaults: admin `admin@yogsakshi.local` / `ChangeMe123!`, `ALLOW_MOCK_PAYMENTS=true` (mock checkout).
`FAKE_RAZORPAY=1` uses test-style keys against an in-process fake Razorpay API, so the real payment code path
runs; pay an order with `POST /__fake-razorpay/pay {"orderId":"order_…","status":"captured"}`.
Other helpers: `POST /__dev/run/{setup|checkSetup|reconcilePayments|refreshCache}`, `GET /__dev/mail`.
Delete `dev/.data/` to start from a fresh, re-seeded Sheet.

## Transport (summary)

- Public reads: `GET {exec}?path=/site-content` → `{ok:true,status,data}`.
- Everything else: `POST {exec}` with `Content-Type: text/plain` body `{method, path, query?, body?, token?}`;
  admin reads are `method:"GET"` inside the POST. Errors: `{ok:false,status,error,code,details?}` (HTTP is always 200).
- CSV: `/bookings/export.csv` (GET or POST) → `data: {filename, mimeType, content}` (BOM, IST, rupees).
- Uploads: `POST /uploads` `{filename, mimeType, dataBase64, folder?}` → `{url, fileId, publicId:"drive:<id>", bytes, format}`.
