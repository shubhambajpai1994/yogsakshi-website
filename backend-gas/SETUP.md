# Setting up the website backend (Google Sheet + Apps Script)

This guide connects your website to your Google Sheet **"Yog Sakshi Website"**. The Sheet becomes the
website's database: bookings, enquiries, testimonials, FAQs, prices and page text all live there.

You only do the full setup **once**. It takes about 20 minutes. You need:

- your Google account (the one that owns the Sheet),
- your Razorpay account (only for online payments; you can add this later),
- the file **`backend-gas/dist/Code.gs`** from the website's GitHub repository.

---

## Part 1: Put the code into the Sheet

1. Open the Google Sheet **Yog Sakshi Website**.
2. In the top menu click **Extensions → Apps Script**. A new tab opens with a code editor.
3. At the top left, click the project name ("Untitled project") and rename it to **Yog Sakshi Backend**. Click **Rename**.
4. On the left you see a file called **Code.gs**. Click it. Select everything in the editor (**Ctrl + A**, or **Cmd + A** on a Mac) and press **Delete**, so the editor is empty.
5. Open `backend-gas/dist/Code.gs` on GitHub. Click the **Copy raw file** button (two overlapping squares, top right of the file).
6. Go back to the Apps Script tab, click inside the empty editor and paste (**Ctrl + V** / **Cmd + V**).
7. Click the **Save** icon (floppy disk) or press **Ctrl + S** / **Cmd + S**.

### Paste the settings file (manifest)

8. On the far left, click the **gear icon (Project Settings)**.
9. Tick **"Show 'appsscript.json' manifest file in editor"**.
10. Click the **< > (Editor)** icon on the far left. A new file **appsscript.json** is now in the list. Click it.
11. Delete everything in it, then copy and paste the contents of `backend-gas/dist/appsscript.json` from GitHub. Save.

> This file sets the time zone to India and tells Google which permissions the website needs.

---

## Part 2: Add your private settings (Script Properties)

These are like passwords. They are stored safely inside your Apps Script project and are **never** visible on the website.

1. Click the **gear icon (Project Settings)** again.
2. Scroll down to **Script Properties** and click **Add script property** for each line below.
3. Type the **Property** name exactly as written (capital letters, underscores), and your own **Value**.

| Property | What to put | Required? |
|---|---|---|
| `ADMIN_EMAIL` | Backup sign-in email for the website screens, used only outside the studio portal (e.g. `/admin?standalone=1`). Inside the portal, admins are signed in automatically from the portal's own user list. | Recommended |
| `ADMIN_PASSWORD` | Backup password that goes with `ADMIN_EMAIL` (at least 8 characters, 12+ is safer; not your portal PIN or Google password). Not needed for signing in through the studio portal. | Recommended |
| `RAZORPAY_KEY_ID` | From Razorpay (see Part 6). Starts with `rzp_test_` or `rzp_live_` | For online payments |
| `RAZORPAY_KEY_SECRET` | From Razorpay, shown together with the Key ID | For online payments |
| `STUDIO_NOTIFY_EMAIL` | Where new booking and enquiry emails should go. If you leave it out, they go to the Google account that owns the Sheet. | Optional |
| `PORTAL_API_URL` | The **studio portal's** web app address (the `apiUrl` in the portal's `config.js`, ends with `/exec`). The website screens inside the portal use it to check your portal sign-in. Leave it out while the portal keeps its current address (that address is built in). Add it only if the portal's Apps Script ever gets a **new** deployment URL. | Optional |
| `META_PIXEL_ID` | Your Meta Pixel (dataset) ID, numbers only. Events Manager → Data sources → your Pixel → Settings. Used by the offer landing page (offer.yogsakshi.com). | For Meta ads |
| `META_CAPI_TOKEN` | A Conversions API access token: Events Manager → your Pixel → Settings → Conversions API → **Generate access token**. Treat it like a password. | For Meta ads |
| `META_TEST_EVENT_CODE` | Only while testing: the code from Events Manager → **Test events** (like `TEST12345`). Remove it when you are done, or real events show only as tests. | Optional |

4. Click **Save script properties**.

> **Without Razorpay keys** the website still works, but the checkout page shows "Online payments are
> being set up. Please message us on WhatsApp to book." Nobody can book without paying.
>
> Do **not** add `ALLOW_MOCK_PAYMENTS` on the real site. It is only for developers testing.

---

## Part 3: Run setup (once)

1. Click the **< > (Editor)** icon and open **Code.gs**.
2. In the toolbar at the top there is a drop-down menu next to **Run** and **Debug**. Choose **setup**.
3. Click **Run**.
4. Google asks for permission the first time:
   - Click **Review permissions** and choose your Google account.
   - You will probably see **"Google hasn't verified this app"**. This is normal: the app is your own script, not a public app. Click **Advanced** (small link, bottom left), then **Go to Yog Sakshi Backend (unsafe)**.
   - Google lists what the script may do: manage this spreadsheet, send email as you, connect to Razorpay, store uploaded images in your Google Drive, run the payment check every 10 minutes. Click **Allow**.
5. The **Execution log** opens at the bottom. Wait for **"Setup finished"**.

What setup did:
- created one tab per type of data (Bookings, Enquiries, Testimonials, FAQs and so on),
- copied in your current website content (23 testimonials, 13 FAQs, your blog post, Instagram posts, class times, prices),
- created a Google Drive folder **"Yog Sakshi Website Uploads"** for images you upload in the admin portal,
- turned on an automatic payment check that runs every 10 minutes.

Running **setup** again later is safe. It never duplicates anything and never brings back rows you deleted.

### Check that everything is fine

6. In the drop-down choose **checkSetup** and click **Run**.
7. Read the log. Every line should say **OK** or **NOTE**. If you see **PROBLEM**, the line tells you what to fix. Fix it, then run **checkSetup** again.

---

## Part 4: Publish it (deploy as a web app)

1. Top right, click **Deploy → New deployment**.
2. Click the **gear icon** next to "Select type" and choose **Web app**.
3. Fill in:
   - **Description:** `Website backend`
   - **Execute as:** **Me** (your email)
   - **Who has access:** **Anyone**
4. Click **Deploy**. Click **Authorize access** and **Allow** again if asked.
5. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/AKfy…/exec`.
   Keep it somewhere safe. This is the address of your backend.

> "Anyone" is needed so that visitors of your website can load content and book. Your data is still
> protected: the admin parts need your admin password, and private settings never leave Google.

## Part 5: Connect the website

1. On GitHub, open the website repository and go to **`client/public/config.js`**.
2. Click the **pencil icon (Edit)**.
3. Find the line `apiUrl: "",` and paste your web app URL between the two quotes, so it looks like this
   (change nothing else in the file):
   ```js
     apiUrl: "https://script.google.com/macros/s/AKfy…/exec",
   ```
4. Click **Commit changes…** and then **Commit changes**. GitHub republishes the website in a few minutes.
5. Open your website. The pages should show your content.
6. Open `/portal` (or `/admin`, which takes you there) and sign in to the studio portal with your studio email and PIN.
   The **Website** group in the menu (portal role **Admin** only) holds the website screens. They sign you in
   automatically with your portal sign-in. If one of them ever asks for an email and password instead, use
   `ADMIN_EMAIL` and `ADMIN_PASSWORD` (the message on that screen says why the automatic sign-in did not work).

---

## Part 6: Razorpay keys, and switching from test to live

**Where to find the keys:** Razorpay Dashboard → **Account & Settings** → **API Keys** → **Generate Key**.
Razorpay shows the **Key ID** and the **Key Secret** once. Copy both into Script Properties
(`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`).

- **Test keys** start with `rzp_test_`. Use them first. The checkout looks real, but no money moves
  (Razorpay gives test cards / test UPI on their "Test mode" page). Bookings made with test keys are real rows
  in the Bookings tab, so delete them before going live if you like.
- **Live keys** start with `rzp_live_`. Generate them in the Dashboard after switching the toggle at the top from
  **Test Mode** to **Live Mode** (your Razorpay account must be activated).

**To switch from test to live:** Project Settings → Script Properties → **Edit script properties** → replace
both `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` with the live ones → **Save**. That is all: the change is
used immediately, no new deployment needed. Run **checkSetup** to confirm it says "Razorpay LIVE keys".

You do **not** need to set up a Razorpay webhook. If a client pays but closes the browser before the booking
is confirmed, the automatic check (every 10 minutes) finds the payment and completes the booking.

---

## Updating the code later (keep the same URL)

When the developer sends a new version of `Code.gs`:

1. Extensions → Apps Script → open **Code.gs** → select all → delete → paste the new code → **Save**.
2. Run **setup** once (adds any new columns or tabs; safe).
3. **Deploy → Manage deployments** → click the **pencil (Edit)** on your existing deployment →
   **Version: New version** → **Deploy**.

Always use **Manage deployments → Edit**. If you click "New deployment" instead you get a *new* URL and
would have to change `config.js` again.

## Changing the admin password

Project Settings → Script Properties → edit `ADMIN_PASSWORD` → Save. Everyone who used the backup email/password
is signed out at once. People signed in through the studio portal are not affected: the portal's user list decides who
is an admin (it is asked again every 5 minutes, so removing someone's Admin role there also ends their website access). No new deployment is needed.

If you type the wrong password 10 times, sign-in is blocked for 15 minutes for that email.

---

## The tabs in your Sheet

Row 1 of every tab holds the column names. **Do not rename or delete column names.** You may move columns
around and add your own extra columns (for example "Notes"): the website ignores them and never overwrites them.

| Tab | What it holds | Safe to edit by hand |
|---|---|---|
| **Bookings** | One row per paid booking | `status` (`confirmed` / `cancelled`), add your own notes columns. Do not change amounts, payment IDs or `id`. |
| **Orders** | Payment attempts sent to Razorpay | Do not edit. |
| **Leads** | People from the Meta-ads offer page: call-back requests and offer-page payments, with the ad they came from and which signals Meta received | `notes`. Change the status in the portal (Website → Leads) so Meta gets the signal; editing `status` in the Sheet does not send anything. |
| **Enquiries** | Contact-form messages | `status` (`new`, `read`, `replied`, `archived`); deleting a row is fine. |
| **Testimonials** | Client reviews | `author`, `city`, `text`, `image`, `order`. To hide one, use the admin portal (it can be restored). |
| **Faqs** | Questions and answers | `question`, `answer`, `order`. You can add a row: leave `id` empty, it is filled in automatically. |
| **Blog** | Blog posts | Text columns. Do not change `id` (it is in the post's web address). |
| **Instagram** | Posts shown in the Instagram strip | `url`, `image`, `alt`, `order` |
| **Coupons** | Discount codes | Better in the admin portal. Never edit `usedCount` or `reservations`. |
| **Schedule** | Class batches | `time` (like `6:00 AM`), `info`, `slot`, `order` |
| **Pricing** | The 3 plans | Prices are in **paise** (₹3,999 = `399900`). Use the admin portal for prices to avoid mistakes. |
| **Offers** | The current offer | Use the admin portal. |
| **PageContent** | Edited page text and images | Use the admin portal (the cells hold technical data). |
| **Settings** | Popup banner, contact details, hero images, class days | Use the admin portal. |
| **ContentHistory** | Every change made in the admin portal (with undo) | Do not edit. Old entries are trimmed automatically (keeps about 2,000). |
| **Log** | Errors and warnings | Read-only. Keeps the latest ~1,000 lines. |

Blank rows and incomplete rows are skipped safely. Hand edits appear on the website **immediately** for normal
typing (an automatic refresh runs when you edit). If something still looks old, wait up to 10 minutes, or in
Apps Script choose **refreshCache** and click **Run**, or use "Refresh cache" in the admin portal.

---

## Limits of a free Google account

| Limit | Amount | What it means for you |
|---|---|---|
| Emails per day | 100 | Each booking sends 2 emails (client + you), each enquiry 1. If the limit is reached, bookings still work; the email is skipped and noted in the Log tab. |
| Requests at the same time | 30 | Plenty for bursts of visitors; extra requests wait a moment. |
| Calls to Razorpay per day | 20,000 | Far more than needed. |
| Cells in one Sheet | 10 million | Roughly 250,000 bookings. |

---

## Troubleshooting

| What you see | What to do |
|---|---|
| Website shows the old content / "Backend not reachable" | Check that `config.js` has the URL ending in `/exec`, and that the deployment has **Who has access: Anyone**. |
| Checkout says "Online payments are being set up" | Razorpay keys are missing or still the example values. Add them (Part 6) and run **checkSetup**. |
| "The website database is not set up yet" | Run **setup** again. |
| Admin sign-in says "Admin login is not set up yet" | Add `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8+ characters) in Script Properties. |
| Admin sign-in "Too many failed sign-in attempts" | Wait 15 minutes. |
| The Website screens in the studio portal ask for an email and password | The automatic sign-in did not work. The message says why: "studio portal did not answer" → try again in a minute, and check `PORTAL_API_URL` if the portal got a new address; "role cannot open the website screens" → only the portal role **Admin** can use them; "session could not be used" → sign out of the portal and in again. You can always sign in there with `ADMIN_EMAIL` / `ADMIN_PASSWORD`. |
| The Website group is missing in the studio portal | It is shown to the portal role **Admin** only. Open the portal on the website's address (`…/yogsakshi-website/portal/`), not the portal's own GitHub address. |
| A client paid but there is no booking | Wait 10 minutes (the automatic check runs). The admin dashboard shows "paid, details missing" for payments where the browser closed before the client's details were sent; contact the client with the payment ID from Razorpay. |
| Errors you do not understand | Open the **Log** tab (latest rows at the bottom), and in Apps Script click **Executions** (list icon on the left). |
| You changed the code but nothing changed | You forgot **Manage deployments → Edit → New version** (see "Updating the code later"). |
| "Authorization is required" when running a function | Run **setup** again and click **Allow**. |

Functions you can run from the Apps Script toolbar: **setup**, **checkSetup**, **refreshCache**, **reconcilePayments**.
Never run **doGet** or **doPost** by hand; they are for the website.

---

## The Meta-ads offer page (offer.yogsakshi.com)

The offer page is a separate site (its own GitHub repository, `yogsakshi-offer`). It is **not linked from the website**
and is hidden from Google (`noindex`). It uses this same backend:

* **Leads tab:** every call-back request and every checkout on the page becomes one row per phone number (30 days).
  You get an email for each new lead.
* **Offer prices** (₹1,499 / ₹3,999 / ₹5,999, demo ₹299) are fixed in the code (`12_leads.js`), so the website's own
  prices are never affected. A payment on the page creates a normal booking (source `offer-page`), and you get the usual
  booking emails.
* **Signals to Meta** (with `META_PIXEL_ID` and `META_CAPI_TOKEN` set). The browser Pixel and the server send each event with the same ID, so Meta counts it once:
  * **Lead**: the call-back form.
  * **InitiateCheckout**: the visitor opens the payment.
  * **Purchase** (automatic, with the amount): a payment on the offer page **or** a booking on the main
    website (`yogsakshi.com`) whose phone number matches an offer-page lead from the last 60 days. Either way
    the lead is marked "Joined" and Meta is told, with no action from you — the ad attribution from the first
    click is carried over. It is sent once per person.
  * **QualifiedLead** (optional, manual): you tap "Good lead" in the portal → Website → Leads.
  * **Purchase** (manual): you tap "Joined" for someone who paid a way the system can't see (cash, UPI, a
    Razorpay link on WhatsApp), with the amount you enter.

  In Meta Ads Manager, optimise the campaign for **Purchase** so Meta chases people who actually join. Point the
  ads at the offer page and send anyone you talk to, to the offer page or the website checkout, and conversions
  are reported automatically.
* Test payments (`ALLOW_MOCK_PAYMENTS`) are never reported to Meta.
