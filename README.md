# Yog Sakshi Studio — website + admin portal

A pixel-identical React + TypeScript rebuild of https://yogsakshi.com (React 19.2.3 · React Router 7.12 ·
Tailwind CSS 4.1.18 · Vite/Rolldown · Framer Motion · Lucide icons).

- **Website + admin** (`client/`): a static site hosted free on **GitHub Pages**
  (`https://<your-github-name>.github.io/yogsakshi-website/`). The admin is the **studio portal** at
  `…/yogsakshi-website/portal/` (`…/admin` takes you there): your team portal with a **Website** group for the website screens.
- **Backend** (`backend-gas/`): a **Google Apps Script** web app attached to the Google Sheet
  "Yog Sakshi Website". The Sheet is the database (bookings, enquiries, testimonials, FAQs, blog, prices…).
  Setup steps for the Sheet are in `backend-gas/README.md`.

## 1. Put the website online (one time)

1. Create a **public** GitHub repository named `yogsakshi-website` and upload this folder to it
   (any other name works too; the address follows the repository name).
2. In the repository: **Settings → Pages → Build and deployment → Source: "GitHub Actions"**.
3. Open the **Actions** tab: "Deploy to GitHub Pages" runs on every change to `main` (or click
   "Run workflow"). After ~2 minutes the site is live at `https://<your-github-name>.github.io/yogsakshi-website/`.

Until the backend is connected the site already works: every page shows your current content, and the
booking form shows "Online booking is temporarily unavailable. Please message us on WhatsApp…".

## 2. Connect the backend (paste your Apps Script URL)

1. In the Google Sheet: **Extensions → Apps Script → Deploy → Manage deployments**, copy the
   **Web app URL** (it starts with `https://script.google.com/macros/s/` and ends with `/exec`).
   The deployment must be "Execute as: Me" and "Who has access: **Anyone**".
2. On GitHub, open **`client/public/config.js`**, click the **pencil** (Edit) icon, and paste the URL
   between the quotes:

   ```js
   window.__YS_CONFIG__ = {
     apiUrl: "https://script.google.com/macros/s/AKfy…/exec",
     whatsapp: "917893751525",
   };
   ```

3. Click **Commit changes…** → **Commit changes**. The site redeploys automatically (~2 minutes).
   Open `/portal` (or `/admin`), sign in with your studio email and PIN, and open the **Website** group: the website
   screens sign in by themselves. (If one asks for an email and password, use the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you set
   in Script Properties.)

If you create a **new** Apps Script deployment later, its URL changes: paste the new one the same way.
("Manage deployments → Edit → New version" keeps the same URL.)

## 3. Run it on your Mac (optional)

Install **Node.js 20 or newer** (https://nodejs.org → "LTS"), then in Terminal, in this folder:

```bash
npm install
npm run dev:frontend      # website only, with your real content built in → http://localhost:5173
npm run dev               # website + local copy of the Apps Script backend (port 5000)
```

`dev:frontend` needs no backend: payments run in **test mode** (a "Test payment (dev mode)" dialog, no money
moves; coupon `TEST10` = 10% off). To try your real Google Sheet locally:
`VITE_API_URL=https://script.google.com/macros/s/…/exec npm run dev -w client`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev:frontend` | Website only, answered by built-in sample data (same protocol as Apps Script) |
| `npm run dev` | Backend dev server (`backend-gas`, :5000) + website (:5173, `/exec` proxied to :5000) |
| `npm run typecheck` | Type-check everything |
| `npm test` | Backend tests (`backend-gas`) |
| `npm run build:pages` | GitHub Pages build → `client/dist` (base `/<repo>/`, set `PAGES_BASE` to override) |
| `npm run build` | Build for a custom domain (base `/`) → `client/dist` |
| `npm run build:demo` | Static preview build (`client/dist-demo`, used for the Claude preview link) |
| `npm run fetch-assets` | Re-download images/fonts from yogsakshi.com into `client/public` |
| `npm run sync-portal` | Pull the latest studio portal into `client/portal-upstream/` (unchanged) and check the website add-on still fits. `-- --check` only compares |

## One admin: the studio portal

The team portal (members, renewals, classes, leave, finance…, https://github.com/queriesyogsakshi-oss/yogsakshi-portal)
is published with the website at `…/yogsakshi-website/portal/`, and the **website admin lives inside it**:

- Sign in once, to the portal, with your studio **email + PIN**. The menu has a **Website** group (portal role **Admin**
  only): Dashboard, Bookings, Leads, Enquiries, Testimonials, Class schedule, Pricing & offers, Coupons, Pages, FAQs, Blog,
  Popup banner, Help & guide. These screens sign you in automatically (single sign-on with your portal sign-in).
- Trainers and the Renewals role see exactly the same portal as before; nothing changed for them.
- Old admin links (`…/admin`, `…/admin/pages/about`…) open the matching portal tab. `…/admin?standalone=1` still opens the
  website admin on its own (email + password) in case the portal is ever unavailable.
- Signing out of the portal also signs you out of the website screens.
- The portal still talks to its own Apps Script (its `config.js`); its data and behaviour are exactly the same. The original
  portal address keeps working too (without the Website group).

**After updating to this version**: paste the new `backend-gas/dist/Code.gs` into Apps Script and publish it with
**Manage deployments → Edit → New version** (adds the portal sign-in). Nothing else is needed while the portal keeps its
address; if the portal's Apps Script ever gets a new URL, set the Script Property `PORTAL_API_URL` (see `backend-gas/SETUP.md`).

**Updating the portal**: after the portal repository changes, run `npm run sync-portal` (pulls the latest files byte for byte
into `client/portal-upstream/` and checks that the Website add-on still fits; it stops with an error if not), then commit and
push. Never edit files in `client/portal-upstream/` by hand. Details: `docs/portal-integration.md`.

## Later: your own domain (yogsakshi.com)

1. Repository **Settings → Pages → Custom domain**: enter `yogsakshi.com` and follow GitHub's DNS steps.
2. **Settings → Secrets and variables → Actions → Variables**: add `PAGES_BASE` = `/` and
   `SITE_URL` = `https://yogsakshi.com`, then re-run the deploy workflow.
   (Canonical links, `sitemap.xml` and `robots.txt` then point at yogsakshi.com.)

## How it fits together

- `client/public/config.js` — runtime settings (backend URL, WhatsApp number), not part of the code bundle.
- If the backend URL is empty, unreachable or slower than 8 s, public pages use the content bundled from
  `research/seed-data.json`, so the site never shows a broken page. Booking never silently fails: it shows
  the WhatsApp message instead.
- Every page has its own pre-rendered HTML (`about/index.html`, …) with the right title and link-preview tags;
  `404.html` lets deep links (e.g. new blog posts) open on GitHub Pages.
- Wire protocol, Sheet layout, payments and limits: `docs/backend-gas.md`. API contract: `docs/architecture.md`.

## Docs

- `docs/portal-integration.md` — the studio portal as the admin home: Website tabs, single sign-on, the add-on patch
- `docs/backend-gas.md` — FINAL backend architecture (Apps Script + Sheets), transport contract, resilience
- `docs/architecture.md` — API contract (paths, shapes, rules), payment flow, file ownership
- `docs/research.md`, `docs/design-spec.md` + `docs/_spec/*` — what the live site contains / exact design spec
- `review/*` — live vs clone screenshots for every page
