# Studio portal = the admin home (website admin inside the portal)

The studio team portal (vanilla-JS PWA, https://github.com/queriesyogsakshi-oss/yogsakshi-portal: members, renewals,
classes, leave, finance…) is the **single admin home**. The website admin (pages, prices, bookings, enquiries, blog…)
lives inside it as the **Website** nav group, for the portal role **Admin** only. Owner: Admin/Integration dev.

```
<base>portal/  = client/portal-upstream/ (portal repo, unchanged)  +  client/portal-addon/website.js  +  3-hook patch
   Website tab  ──►  same-origin <iframe name="ys-web" src="../admin/<screen>?embed=1">  (the React admin, embed mode)
<base>admin/<screen>          → redirects to <base>portal/#/web-<screen> (deep link kept)
<base>admin?standalone=1      → the standalone React admin (escape hatch; kept for that browser tab)
```

## 1. Files and rules

| Path | What | Edited here? |
|---|---|---|
| `client/portal-upstream/` | The portal repo, **byte for byte** (incl. its `config.js` = its own Apps Script). `.gitattributes`: `-text`. | **Never.** `npm run sync-portal` only. |
| `client/portal-addon/website.js` | The add-on: Website tabs, frame, single sign-on, guards (plain ES5-style JS like the portal). | Yes |
| `client/portal-addon/compose.mjs` | `PATCH` (the 3 hooks) + `composePortal()` = upstream + add-on. Used by the build, the dev server and `sync-portal`. | Yes (anchors) |
| `client/portal-addon/compose.test.mjs` | Patch / byte-identity / tab-mapping tests (part of `npm test`). | Yes |
| `client/vite/portal.ts` | Vite plugin: dev server serves the composed portal from memory; `vite build` writes it to `<outDir>/portal/` (not in the demo build). | Yes |
| `client/src/components/admin/portalBridge.ts` | Admin mode (embed / redirect / standalone), `tabForPath`, postMessage helpers. | Yes |
| `scripts/sync-portal.mjs` | Pull the portal from GitHub into `portal-upstream/`, check the patch, verify a build. | Yes |

### The patch (`PATCH` in `compose.mjs`) — every anchor must match exactly once, otherwise the build and `sync-portal` fail
1. `index.html`, before `<script src="app.js"></script>`: `<script src="../config.js"></script>` (the website's runtime config →
   `window.__YS_CONFIG__.apiUrl`, a different global from the portal's `window.YS_CONFIG`) and `<script src="website.js"></script>`.
2. `app.js`, after the `const roleLabel = …` line (TABS / myTabs exist by then):
   `const WEB = window.YSWebsiteAddon ? window.YSWebsiteAddon.init({ TABS, IC, view, ask, toast, setBadge, go }) : null;`
   → website.js adds 13 tabs `web-*` with `roles: ['Admin']` and their icons.
3. `app.js`, the Admin nav line: `… + g3.map(navBtn).join('')` gets `+ (WEB ? WEB.navGroup(keys, navBtn) : '')` → the
   "Website" group after Overview…/Studio/Reach out.

Because the tabs are Admin-only and are appended after the portal's own tabs, nothing changes for Trainer / Renewals,
and the Admin's bottom nav (first 4 tabs + More), first tab (Overview), badges and hash routes stay the same.

### `npm run sync-portal`
- `npm run sync-portal` — clone the portal (`git clone --depth 1`, tarball fallback), **check the patch first** (exit 2 and
  nothing changed if an anchor moved), then copy it byte for byte into `client/portal-upstream/`. Commit + push.
- `-- --check` compare with GitHub (exit 1 when behind) + patch check; `-- --from <dir>` use a local clone; `-- --ref <sha>`.
- `-- --verify-dist [--dist client/dist]` after a build: `dist/portal/` must equal upstream + add-on (sha256). Run it locally after a build.
- When an anchor moved: read the new upstream lines, update `PATCH`, run `node --test client/portal-addon/compose.test.mjs`.

## 2. Website tabs (`website.js`)

| Tab | Label | Screen | | Tab | Label | Screen |
|---|---|---|---|---|---|---|
| `web-dashboard` | Dashboard | `/admin` | | `web-pricing` | Pricing & offers | `/admin/pricing` |
| `web-bookings` | Bookings | `/admin/bookings` | | `web-coupons` | Coupons | `/admin/coupons` |
| `web-leads` | Leads | `/admin/leads` | | `web-pages` | Pages | `/admin/pages/home` (+ every `/admin/pages/*`) |
| `web-enquiries` | Enquiries | `/admin/enquiries` | | `web-faqs` | FAQs | `/admin/faqs` |
| `web-testimonials` | Testimonials | `/admin/testimonials` (+ instagram, video gallery) | | `web-blog` | Blog | `/admin/blog` |
| `web-schedule` | Class schedule | `/admin/schedule` | | `web-popup` | Popup banner | `/admin/popup-banner` |
| | | | | `web-guide` | Help & guide | `/admin/guide` |

- **One frame for all Website tabs**, created on the first visit (`.web-host` in `.main`, after `#view`). Switching Website
  tabs = `postMessage navigate` → in-app navigation (instant; the screen's own unsaved-changes guard applies). Portal tabs
  hide the frame (`.main.web-on` class, removed by a MutationObserver on `#view`) but keep it loaded, so edits survive a
  look at Members. A refresh button / sign-in again recreates it.
- **Look**: on Website tabs the portal's title bar is hidden (the screen has the same title bar), the frame spans the content
  area edge to edge and fills the window (desktop: from the top; phones: under the portal top bar, above the bottom nav — no
  page scroll, the screen scrolls inside). The Admin sidebar menu scrolls (logo + sign-out stay visible); the phone "More"
  sheet gets a "Website" heading; "View website ↗" ends the group; the studio assistant button is hidden on Website tabs
  (it would cover Save buttons). New-enquiries badge on "Enquiries" (`GET /admin/summary`, at most once a minute).
- **Messages** (same origin only, frame ⇄ parent checked on both sides):

  | Direction | Message | Meaning |
  |---|---|---|
  | frame → portal | `{source:'ys-web', type:'ready'}` | app listening (queued `navigate` is sent) |
  | frame → portal | `{type:'route', path}` | screen changed (link, save + redirect, guard "stay") → portal selects the matching tab (`go()`, no reload) |
  | frame → portal | `{type:'dirty', dirty}` | unsaved changes → portal asks before **Sign out** / refresh, and `beforeunload` |
  | frame → portal | `{type:'signin-needed'}` | the website refused the token (401) → portal re-runs single sign-on once per 30 s |
  | portal → frame | `{source:'ys-portal', type:'navigate', path}` | a Website tab was clicked |
  | portal → frame | `{type:'sso', ok, status, error}` | result of a re-sign-on |
- **Deep links**: `/admin/<screen>` stores the exact path in `sessionStorage.ys_web_goto` and goes to `portal/#/web-<screen>`;
  website.js opens that path in the frame (after the portal sign-in if needed).

## 3. Single sign-on

1. website.js reads the portal session `localStorage.ys_t` and calls the **website** backend (`apiUrl` from `../config.js`;
   dev: `/exec`) `POST /auth/portal {portalToken}` (envelope `{method,path,body}`, `text/plain`).
2. `backend-gas/src/03_auth.js hPortalLogin_`: asks the **portal's** Apps Script (Script Property `PORTAL_API_URL`, default = the
   URL in the portal's `config.js`) `{fn:'apiInit', args:[token]}`; role must be `Admin` → a normal website admin session
   (a 6 h "portal session" that does not depend on `ADMIN_EMAIL`/`ADMIN_PASSWORD`; the portal is asked again every 5 min, so a removed Admin role or a portal sign-out ends it, while a portal outage does not). 401 ended portal session, 403 other role,
   502 portal unreachable / odd reply, 503 setup, 429 after 10 failures per token / 60 overall per 15 min. A checked portal token
   is cached 5 min. Tests: `backend-gas/test/sso.test.mjs`.
3. website.js stores `ys_admin_token`, `ys_admin_expires`, `ys_admin_user` (studio user's name) and `ys_admin_sso=1` — the
   React admin's own keys — then opens the frame. A refusal is remembered 5 min (no retry storm); the frame then opens with
   `?sso=<status>` and shows the normal **email + password** sign-in with the reason. A website login made there is kept
   (`ys_admin_sso` removed).
4. **Portal sign-out** (or portal session expiry) → website.js calls `/auth/logout` and removes those keys (shared devices).

## 4. React admin modes (`portalBridge.ts`, `pages/admin/AdminLayout.tsx`)

- **embed**: in a frame and `?embed=1` or `window.name === 'ys-web'` (survives in-app navigation and reloads). No sidebar,
  phone top bar, bottom nav or More sheet; `<html data-admin-embed>`; login screen without the art panel; on 401 the shell
  asks the portal for a fresh sign-on ("Signing you in with your studio account…") before showing the login.
- **redirect**: everything else outside a frame → portal tab (see deep links).
- **standalone**: `?standalone=1` (sessionStorage `ys_admin_standalone`, this tab only), the static demo build, or inside a
  foreign frame. Same screens with the portal-style sidebar; "Open in the studio portal" link.
- The old "Studio portal inside the admin" (`StudioPortal.tsx`, `/admin/studio`) is gone (it was circular now).

## 5. Dev and testing

- `npm run dev`: backend-gas dev server (:5000) has a **mock portal API** `POST /__portal/exec` (`backend-gas/dev/mock-portal.mjs`,
  sign-ins `admin@studio.test` / `trainer@studio.test` / `renewals@studio.test`, PIN `1234`, made-up data) and uses it as
  `PORTAL_API_URL`; Vite proxies `/__portal` and (env `PORTAL_DEV_API_URL`, set by `npm run dev`) serves the portal's
  `config.js` pointing at it. Builds never contain the dev config or the `__YS_WEB_DEV_API__` prelude.
  `npm run dev:frontend` serves the portal with its real `config.js` (as before). `DEV_DATA_DIR` = separate dev data folder.
- `npm test` runs `compose.test.mjs` too. Browser checks done for this change (Playwright, screenshots in
  `review/unified-portal/`, gitignored): every portal tab × role (Admin, Trainer, Renewals) × desktop/phone pixel-identical to
  the untouched portal on the same mock data; SSO happy path + 401/403/502/503/network; revoked token → silent re-sign-on;
  CRUD in every Website screen through the portal (55 checks); unsaved-changes guards; deep links; standalone; phone layout;
  the Pages build under `/yogsakshi-website/`; public pages pixel- and DOM-identical to the previous build.

## 6. Coupling points (check after a big portal update)
`localStorage.ys_t`, `TABS` / `IC` / `view` / `ask` / `toast` / `setBadge` / `go` in app.js, `#app > .shell` / `.login`,
`.main` + `#view` + `.topbar`, `#nav [data-t]`, `#bnav`, `.sheet .nav [data-st]`, `#lo` `#slo` `#ref` `#mref`, `.ask-fab`,
`.side` / `.nav` CSS, hash routes `#/<tab>`.
