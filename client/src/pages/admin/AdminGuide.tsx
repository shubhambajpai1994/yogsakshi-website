/**
 * Help & Guide — ported from the live AdminGuide, adapted to this admin
 * (Google Sheet + Drive backend, Dashboard, Bookings, per-section saves).
 */
import type { ReactNode } from 'react';
import { AlertTriangle, Lightbulb } from 'lucide-react';
import { AdminPage } from '@/components/admin/ui';

const SECTIONS = [
  { id: 'getting-started', title: 'Getting started' },
  { id: 'saving', title: 'How saving works' },
  { id: 'dashboard', title: 'Dashboard and Bookings' },
  { id: 'pages', title: 'Pages' },
  { id: 'pricing', title: 'Pricing & Offers' },
  { id: 'coupons', title: 'Coupon codes' },
  { id: 'popup', title: 'Popup Banner' },
  { id: 'schedule', title: 'Class Schedule' },
  { id: 'reviews-faqs-blogs', title: 'Testimonials, Instagram, FAQs and Blogs' },
  { id: 'enquiries', title: 'Enquiries' },
  { id: 'emails', title: 'Emails the website sends' },
  { id: 'sheet', title: 'Your Google Sheet' },
  { id: 'good-to-know', title: 'Good to know and common problems' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];

function Section({ id, summary, children }: { id: SectionId; summary: string; children: ReactNode }) {
  const title = SECTIONS.find((s) => s.id === id)?.title ?? id;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 min-w-0 rounded-xl border border-(--admin-line)/50 bg-(--admin-raised) p-4 sm:p-6">
      <h2 id={`${id}-title`} className="text-lg font-semibold text-(--admin-fg)">
        {title}
      </h2>
      <p className="mt-1 text-sm text-(--admin-muted)">{summary}</p>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-(--admin-body) break-words">{children}</div>
      <p className="mt-6 text-xs">
        <a href="#contents" className="text-(--admin-accent) underline-offset-2 hover:underline">
          Back to contents
        </a>
      </p>
    </section>
  );
}
const H3 = ({ children }: { children: ReactNode }) => <h3 className="pt-2 text-base font-semibold text-(--admin-fg)">{children}</h3>;
const Steps = ({ children }: { children: ReactNode }) => <ol className="list-decimal space-y-1.5 pl-5">{children}</ol>;
const Bullets = ({ children }: { children: ReactNode }) => <ul className="list-disc space-y-1.5 pl-5">{children}</ul>;
const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-(--admin-fg)">{children}</strong>;
function Note({ children }: { children: ReactNode }) {
  return (
    <div role="note" className="flex gap-3 rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-(--admin-info)">
      <Lightbulb size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-semibold">Good to know</p>
        <div className="mt-1 space-y-2 text-(--admin-body)">{children}</div>
      </div>
    </div>
  );
}
function Careful({ children }: { children: ReactNode }) {
  return (
    <div role="note" className="flex gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-(--admin-warning)">
      <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-semibold">Be careful</p>
        <div className="mt-1 space-y-2 text-(--admin-body)">{children}</div>
      </div>
    </div>
  );
}

export default function AdminGuide() {
  return (
    <AdminPage title="Help & Guide" subtitle="How to use each screen of the admin panel, in simple steps.">
      <div className="space-y-6 max-w-4xl">
        <nav id="contents" aria-labelledby="contents-title" className="scroll-mt-24 rounded-xl border border-(--admin-line)/50 bg-(--admin-raised) p-4 sm:p-6">
          <h2 id="contents-title" className="text-lg font-semibold text-(--admin-fg)">
            Contents
          </h2>
          <p className="mt-1 text-sm text-(--admin-muted)">Tap a topic to jump to it.</p>
          <ol className="mt-3 grid gap-1.5 sm:grid-cols-2 list-decimal pl-5 text-sm">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-(--admin-accent) underline-offset-2 hover:underline">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <Section id="getting-started" summary="What the admin panel is, how to sign in and out, and how to move around.">
          <p>
            The admin panel is where you change your website. You can change photos, words, prices, the offer, class times, reviews, questions and blog posts. You can
            also see bookings and read the messages visitors send you. Everything is stored in your Google Sheet “Yog Sakshi Website”.
          </p>
          <H3>Signing in</H3>
          <p>
            The website screens are part of your <B>studio portal</B>. There is one place to sign in: the portal, with your studio <B>email and PIN</B>.
          </p>
          <Steps>
            <li>
              Open the studio portal (<B>your website address followed by /portal</B>; <B>/admin</B> takes you there too).
            </li>
            <li>Sign in with your studio email and PIN.</li>
            <li>
              Open any screen in the <B>Website</B> group of the menu. You are signed in to the website screens automatically (only the portal&apos;s{' '}
              <B>Admin</B> role sees this group).
            </li>
          </Steps>
          <p>
            If the website screens ever ask for an email and password instead, the automatic sign-in did not work (the message says why). Use the website admin
            email and password (the ones set in the Apps Script properties), or sign out of the portal and in again.
          </p>
          <H3>Signing out</H3>
          <p>
            Signing out of the portal also signs you out of the website screens. The website screens also sign out by themselves after <B>6 hours</B>; inside the portal
            they sign you in again automatically. A yellow bar warns you 10 minutes before, so you can save. If you were in the middle of editing Pages, your unsaved
            changes are kept in that browser tab (see “How saving works”).
          </p>
          <H3>The menu</H3>
          <p>
            The portal menu is on the left (on a phone: the bar at the bottom, and <B>More</B> for the full menu). The <B>Website</B> group has these screens:
          </p>
          <Bullets>
            <li>
              <B>Dashboard</B>: bookings, revenue, new messages and what's live, at a glance.
            </li>
            <li>
              <B>Bookings</B>: every paid booking with the client's details, and a CSV download.
            </li>
            <li>
              <B>Leads</B>: people from your Meta ads on the offer page. Call them, then tap <B>Good lead</B> or <B>Joined</B> so Meta learns who your best clients are.
            </li>
            <li>
              <B>Enquiries</B>: messages from the Contact Us form. A red number shows how many are new.
            </li>
            <li>
              <B>Testimonials</B>: customer reviews, the Instagram feed and the video gallery.
            </li>
            <li>
              <B>Class schedule</B>: class days and batch times.
            </li>
            <li>
              <B>Pricing &amp; offers</B>: plan prices, bonuses and the offer.
            </li>
            <li>
              <B>Coupons</B>: discount codes customers can type at checkout.
            </li>
            <li>
              <B>Pages</B>: photos and words on every page, Google titles and your contact details.
            </li>
            <li>
              <B>FAQs</B>: questions and answers.
            </li>
            <li>
              <B>Blog</B>: blog articles.
            </li>
            <li>
              <B>Popup banner</B>: the popup visitors see when they open the website.
            </li>
            <li>
              <B>Help &amp; guide</B>: this page.
            </li>
          </Bullets>
          <p>
            <B>View website</B> at the end of the Website group opens your website in a new tab. You can switch between portal screens (Members, Renewals…) and
            website screens at any time: a website screen you were editing stays as you left it.
          </p>
          <Note>
            <p>If you see a red “Backend not reachable” bar, the Google Sheet backend is not answering. Check your internet, then press Check again. Nothing can be saved until it is back.</p>
          </Note>
        </Section>

        <Section id="saving" summary="Nothing goes live until you save. You can check, reset and undo your changes.">
          <p>
            On <B>Pages</B>, <B>Pricing &amp; Offers</B>, <B>Class Schedule</B> and <B>Popup Banner</B>, the bar at the bottom says <B>Unsaved changes</B> while you edit.
            Testimonials, FAQs, Blogs, Coupons and Enquiries save straight away when you press their own save button.
          </p>
          <H3>Saving your changes</H3>
          <Steps>
            <li>Make your changes.</li>
            <li>
              Press <B>Save changes</B> (on Pages you can also press <B>Save section</B> at the bottom of one section to save just that part).
            </li>
            <li>
              On Pricing &amp; Offers a box called <B>Check before saving</B> lists every change in plain words. Read it, then press <B>Save</B>, or <B>Go back</B> to keep editing.
            </li>
            <li>You see a “Saved” message. Visitors see the changes the next time they open the website.</li>
          </Steps>
          <p>
            If something is wrong, for example text that is too long or a photo without a description, a red message appears under the box. Nothing is saved, and your
            changes stay on the screen. Fix the problem and press save again.
          </p>
          <H3>Leaving without saving</H3>
          <p>
            If you try to leave a screen with unsaved changes, you are asked: “You have unsaved changes on this page. Leave without saving them?” If you leave, those
            changes are lost. Your browser also asks before you close or reload the tab.
          </p>
          <H3>Reset to original</H3>
          <p>
            Each section on Pages has a <B>Reset to original</B> link (on photo sets: <B>Reset all photos to original</B>). It fills the section with what the website first
            came with. Nothing changes on the website until you save.
          </p>
          <H3>Undo recent changes</H3>
          <p>Use this when you saved something by mistake.</p>
          <Steps>
            <li>
              Press <B>Undo recent changes</B> at the top right of the screen.
            </li>
            <li>You see a list of saves, newest first, with what each one changed and who saved it.</li>
            <li>
              Press <B>Restore this copy</B> on the one you want, then <B>Restore</B>. It is live on the website straight away.
            </li>
          </Steps>
          <Note>
            <p>A restore brings back how things were just before that save. A restore can itself be undone, because it is saved in the history too.</p>
          </Note>
          <H3>Unsaved changes kept in the tab</H3>
          <p>
            If you are signed out while you have unsaved changes on Pages, they are kept in that browser tab. Sign in again in the same tab and open the same page. You
            see “You have unsaved changes from earlier in this tab.” Press <B>Restore your unsaved changes</B> or <B>Discard them</B>. If you close the tab, the changes are lost.
          </p>
        </Section>

        <Section id="dashboard" summary="See how the studio is doing and find any booking.">
          <H3>Dashboard</H3>
          <p>
            The cards show bookings today, in the last 7 and 30 days, the money received, new enquiries, whether an offer is live and how many coupons are active. Below
            are the latest bookings and messages. Press <B>Refresh</B> to update the numbers.
          </p>
          <Careful>
            <p>
              A red box “payment received without booking details” means a client paid but closed the browser before the booking was saved. The website checks Razorpay
              every 10 minutes and creates the booking by itself. If the box stays, look in the Orders tab of your Google Sheet and contact the client.
            </p>
          </Careful>
          <H3>Bookings</H3>
          <Bullets>
            <li>Search by name, email, WhatsApp number, receipt number or payment id.</li>
            <li>Filter by dates (India time), plan, batch or coupon code. Quick buttons choose Today, the last 7 days or the last 30 days.</li>
            <li>
              The cards above the list show how many bookings match and how much was paid. Test bookings (made while payments are in test mode) are hidden unless you tick
              <B> Include test payments</B>.
            </li>
            <li>
              Press a booking (or <B>View</B>) to see everything the client filled in, including health information, the Razorpay payment id and the receipt. Use the
              WhatsApp, Call and Email buttons to contact them.
            </li>
            <li>
              <B>Export CSV</B> downloads every booking that matches your filters, ready for Excel or Google Sheets.
            </li>
          </Bullets>
          <Careful>
            <p>Health details are private. Do not share the CSV file or screenshots of a booking with anyone outside the studio.</p>
          </Careful>
        </Section>

        <Section id="pages" summary="Change the photos and words on each page, Google titles, logos and your contact details.">
          <H3>The tabs</H3>
          <p>
            At the top of the Pages screen there is one tab for each part of the website: <B>Home</B>, <B>About</B>, <B>Classes</B>, <B>Checkout</B>, <B>Contact</B>,{' '}
            <B>FAQ</B>, <B>Blog</B>, <B>Terms</B> and <B>Site-wide</B> (things used on every page, such as your contact details, logos, the menu, the footer and button labels).
          </p>
          <p>Each tab is saved on its own. Save one tab before you move to the next.</p>
          <H3>Sections</H3>
          <p>
            Each tab is split into sections in the same order as the page, for example “Top banner”. Tap a section name to open or close it. Press <B>Expand all</B> to open
            them all. <B>Google search</B> is always last. A yellow “Unsaved” label shows which sections you changed.
          </p>
          <H3>Replacing a photo</H3>
          <Steps>
            <li>Open the section and find the photo card.</li>
            <li>
              Read <B>Recommended</B> (best size and shape) on the card.
            </li>
            <li>
              Press <B>Replace image</B> and choose a photo from your device. It is made smaller automatically and uploaded to your Google Drive folder “Yog Sakshi Website
              Uploads”.
            </li>
            <li>The card shows “New image, not saved yet”. Read any yellow warnings.</li>
            <li>Save the section.</li>
          </Steps>
          <Note>
            <p>Use a photo at least as big as the recommended size, and about the same shape. If the shape is different, a warning tells you it will be cropped or shown with empty bands. You can still save.</p>
            <p>
              The Home and Checkout cut-out pictures and the four class icons need a transparent background (a PNG or WebP cut-out). A photo with a normal background is
              refused, because it would show as a rectangle.
            </p>
            <p>
              <B>Use built-in image</B> on a photo card puts back the website's original photo.
            </p>
          </Note>
          <H3>Photo sets</H3>
          <p>
            <B>About photos</B> (2 to 6 photos) and <B>Classes photos</B> in the Classes top banner (1 to 8 photos) show several photos. <B>Add a photo</B> uploads a new
            one. <B>Add an original photo…</B> puts back one of the built-in photos. The arrows change the order and the bin removes a photo. Each photo needs a short
            description (alt text). For the Classes photos, keep the person in the right part of the photo, because text covers the left side.
          </p>
          <H3>Editing words</H3>
          <p>
            Each box shows a counter, like <B>25 / 40</B>. If you type too much it turns red and says how many characters are too many, and saving is refused. Boxes
            marked <B>(optional)</B> may be left as they are; if you empty a box, the original wording is shown.
          </p>
          <p>
            Where you see “Use **double stars** for bold and *single stars* for italic”, you can write <B>**No Refund**</B> to show <strong>No Refund</strong>, or <B>*daily*</B> to show{' '}
            <em>daily</em>. A small “Shows as” line previews it.
          </p>
          <H3>Lists, cards and stories</H3>
          <p>
            Some sections hold a list, facts (a label and a value), cards (a title and a text) or a story (paragraphs and a quote). Where it is allowed you can add, remove and
            move items. Some have a fixed number, for example the four Stats band numbers or the six menu items. For quotes, do not type quotation marks; the page adds them.
          </p>
          <H3>Offer text (“While an offer is on”)</H3>
          <p>
            Some sections have a fold called <B>While an offer is on (optional)</B>. It says whether the offer is on right now. Write different words there to show them only
            while the offer is switched on in Pricing &amp; Offers. Leave a box empty to show the normal words during the offer.
          </p>
          <H3>Google search</H3>
          <p>
            Every page tab ends with a <B>Google search</B> section: a title (up to 60 characters) and a description (up to 160), with a small picture of how it may look on
            Google. Say clearly what the page offers, for example “Online Yoga Classes: Timings and Plans | Yog Sakshi”.
          </p>
          <H3>Site-wide: contact details</H3>
          <Bullets>
            <li>
              <B>Phone (calls and WhatsApp)</B>: start with + and the country code, for example +917893751525. The box shows how it will look.
            </li>
            <li>
              <B>Public email</B>: the address shown on the website. It does not change where booking and enquiry emails go.
            </li>
            <li>
              <B>Instagram, Facebook, YouTube and LinkedIn links</B>: must start with https://. Leave one empty to hide it.
            </li>
          </Bullets>
          <H3>Site-wide: logos, menu, footer and buttons</H3>
          <p>
            The header logo, menu and footer logo, backgrounds, the contact section photo (shown on Home and About), the six menu names (up to 10 characters each and 46
            together, so they fit on one line), menu badges, footer headings and links, and the words on every “Book your class”, “View pricing plans” and “Message us” button.
          </p>
        </Section>

        <Section id="pricing" summary="Set plan prices and bonuses, and run an offer with free months.">
          <H3>Prices</H3>
          <Steps>
            <li>Type the price of each plan in rupees, for example 9,999.</li>
            <li>
              Choose one plan as <B>Best Value</B>. That plan gets a badge; <B>Best Value badge text</B> sets its words (up to 20 characters).
            </li>
          </Steps>
          <H3>Bonuses</H3>
          <p>
            The bonus list (1 to 6 items), for example “Complimentary Diet Plan”. Use the arrows to reorder and the bin to remove. <B>Included with</B>: tick the plans that
            get the bonuses; the screen shows what the website will say. <B>Pricing card bonus line</B> and <B>Classes hero bonus fact</B> are the short lines on the pricing
            cards and the Classes banner.
          </p>
          <H3>Running an offer</H3>
          <Steps>
            <li>
              Fill in <B>Offer name (admin only)</B>, the <B>Offer tag</B> (up to 30 characters) and the <B>Offer headline</B> (up to 80).
            </li>
            <li>
              Optionally set <B>Starts</B> and <B>Ends</B> (India time). Outside those dates the offer is hidden even when switched on.
            </li>
            <li>
              For each plan set <B>Free months added on top</B> (0 to 12). The green line tells you the result, for example “Customer pays for 3 months and practises for 6.”
            </li>
            <li>
              If you want, add an <B>Old price, shown crossed out</B> for each plan.
            </li>
            <li>
              Set <B>Custom-amount free months</B> for payments made with the “Pay agreed amount” link.
            </li>
            <li>Add the offer strip pictures, if you have them.</li>
            <li>
              Turn on <B>Offer on the website</B>, press <B>Save changes</B>, read the check list and press <B>Save</B>.
            </li>
          </Steps>
          <p>To end the offer, turn the switch off and save. Your offer settings are kept for next time.</p>
          <Careful>
            <p>The offer can only be switched on when it gives free months or shows an old price. An old price must be higher than the current price; use a price you really charged before.</p>
            <p>A yellow warning appears if a longer plan costs more per month of practice than a shorter plan. Check your prices and free months if you see it.</p>
          </Careful>
          <H3>Offer strip</H3>
          <p>
            A designed banner at the top of the Home, Classes and plan Checkout pages, shown only while the offer is on. Desktop: 2048 × 768 pixels. Mobile: 1080 × 600
            pixels. Type all the words that are in the picture into the alt text. The optional link can be a page of your website starting with /, for example
            /checkout#your-details, or a full https:// link.
          </p>
          <Note>
            <p>The preview on the right shows the pricing cards with your unsaved prices and offer. Prices and offers apply to new payments only; past bookings never change.</p>
          </Note>
        </Section>

        <Section id="coupons" summary="Discount codes customers can type at checkout when they book a plan.">
          <H3>Adding a coupon</H3>
          <Steps>
            <li>
              Press <B>Add coupon</B>.
            </li>
            <li>
              <B>Code</B>: 3 to 30 letters, numbers, dashes or underscores, for example DIWALI-500. Letters become capitals by themselves; customers can type small or capital letters.
            </li>
            <li>
              <B>Discount type</B>: <B>Percentage</B> (1 to 100) or <B>Fixed amount (₹)</B> in whole rupees.
            </li>
            <li>
              <B>Plans</B>: tick the plans the code works on. Leave every box empty for all plans.
            </li>
            <li>
              <B>Start day</B>, <B>Last day</B> and <B>Use limit</B> are optional. The code works from the start of the start day until the end of the last day (India time).
            </li>
            <li>
              Check the green example line, then press <B>Save coupon</B>.
            </li>
          </Steps>
          <Bullets>
            <li>The price never goes below ₹1, however big the discount.</li>
            <li>
              <B>Use limit</B> counts paid bookings only. The list shows “3 of 50 used”.
            </li>
            <li>
              <B>Switch off</B> stops a code working; <B>Switch on</B> brings it back. <B>Delete</B> appears only for a code that has never been used.
            </li>
          </Bullets>
          <Note>
            <p>Coupons work on plan bookings only, not on the “Pay agreed amount” link. An offer's free months still apply together with a coupon.</p>
          </Note>
        </Section>

        <Section id="popup" summary="The popup picture visitors see when they open the website.">
          <Bullets>
            <li>
              <B>Show popup on the website</B>: the on/off switch.
            </li>
            <li>
              <B>Show</B>: <B>Whenever switched on</B>, or <B>Only while an offer is on</B> to tie it to the offer in Pricing &amp; Offers.
            </li>
            <li>
              <B>Desktop image</B>: 1200 × 800 pixels (landscape). <B>Mobile image (optional)</B>: 1080 × 1350 pixels (portrait); without it, phones show the desktop image.
            </li>
            <li>
              <B>Alt text</B>: type the words that are in the picture.
            </li>
            <li>
              <B>Link</B> and <B>Button text</B> (optional): where tapping goes, and a button under the picture.
            </li>
          </Bullets>
          <p>
            Press <B>Save popup banner</B>. The change is live straight away. Each visitor sees the popup at most once every 24 hours; saving a new banner shows it again to
            everyone. The preview on the right shows how it looks on a computer and on a phone.
          </p>
        </Section>

        <Section id="schedule" summary="Choose the class days and the daily batch times.">
          <Bullets>
            <li>
              <B>Class days</B>: tick the days with classes. At least one day is needed.
            </li>
            <li>
              <B>Daily batches</B>: each batch has a <B>Start time (IST)</B> and an <B>Instructor</B> line. Every batch is 60 minutes and runs on every class day.
            </li>
            <li>
              <B>Add batch</B> adds one (up to 8). The bin removes one (at least one must stay). Each batch needs a different start time; the latest start is 11:00 PM.
            </li>
          </Bullets>
          <p>
            Press <B>Save schedule</B>. The timetable preview shows how the Classes page will look. The schedule appears on Home, Classes (with the weekly timetable), in the
            menu, and as the batch choices on both Checkout pages.
          </p>
          <Careful>
            <p>A change applies to new bookings only. Clients who already paid keep their batch. If you change a time, tell your current clients yourself.</p>
          </Careful>
        </Section>

        <Section id="reviews-faqs-blogs" summary="Add, edit, reorder and remove reviews, Instagram posts, videos, questions and blog articles.">
          <H3>Testimonials</H3>
          <p>
            Press <B>Add Testimonial</B>, type the <B>Testimonial Text</B> and the <B>Author Name</B> (the <B>City</B> is optional) and save. The preview shows how the card looks on
            the website. Drag a card, or use the arrow buttons, to change the order. The bin removes a review from the website; it moves to <B>Removed</B>, where{' '}
            <B>Restore</B> brings it back.
          </p>
          <H3>Instagram feed and Video gallery</H3>
          <p>
            On the same screen, the <B>Instagram feed</B> tab holds the posts shown in the Instagram section (the first 6, in order). Paste the post link (starting with
            https://www.instagram.com/) and upload its picture. The <B>Video gallery</B> tab holds video links with a cover picture.
          </p>
          <H3>FAQs</H3>
          <p>
            Press <B>Add FAQ</B>, type the question and the answer (press Enter for a new paragraph). New questions go to the end; drag or use the arrows to change the order. If
            you delete every FAQ, the website shows a set of built-in questions instead. The FAQ page title, banner and help box are on the FAQ tab in Pages.
          </p>
          <H3>Blogs</H3>
          <Steps>
            <li>
              Press <B>Add Post</B> and type the <B>Title</B>. <B>Author</B>, <B>Category</B> and <B>Date shown</B> are optional.
            </li>
            <li>Choose a cover photo (needed for a new post). JPEG, PNG or WebP up to 40 MB; it is made smaller automatically.</li>
            <li>
              Write a short <B>Excerpt</B> for the blog list and the <B>Content</B>. Each new line becomes a new paragraph. Use <B>Preview</B> to check.
            </li>
            <li>
              Press <B>Publish Post</B> (or <B>Update Post</B>). It is live straight away.
            </li>
          </Steps>
          <Careful>
            <p>A phone number or email typed inside an FAQ answer or a blog post does not change when you change your contact details in Pages. Edit those by hand.</p>
          </Careful>
        </Section>

        <Section id="enquiries" summary="Read and answer the messages visitors send from the Contact Us page.">
          <p>
            Every message from the Contact Us form is saved here, newest first, and a copy is emailed to the studio inbox. Use the buttons at the top to see <B>New</B>,{' '}
            <B>Read</B>, <B>Replied</B>, <B>Archived</B> or <B>All</B> messages, or search by name, email, phone or words in the message.
          </p>
          <H3>Replying</H3>
          <Steps>
            <li>
              Tap the phone number to call, <B>WhatsApp</B> to open a chat, or the email address to write an email.
            </li>
            <li>
              When you have answered, press <B>Mark replied</B>. Use <B>Archive</B> for messages you are done with, or choose any status in the list.
            </li>
          </Steps>
          <p>
            The bin deletes a message after asking you first. It cannot be undone from this screen.
          </p>
        </Section>

        <Section id="emails" summary="The emails the website sends by itself, and where they go.">
          <Bullets>
            <li>
              <B>Booking confirmed</B> (to the client): sent after a client pays, with the plan, batch, joining date and your WhatsApp number.
            </li>
            <li>
              <B>New booking</B> (to the studio): the booking details and amount paid.
            </li>
            <li>
              <B>New website enquiry</B> (to the studio): one for each Contact Us message.
            </li>
          </Bullets>
          <Note>
            <p>
              Emails are sent from your Google account (up to about 100 a day on a free account). The studio inbox is set in the Apps Script properties
              (STUDIO_NOTIFY_EMAIL); you cannot change it in the admin panel. The client email never includes health, age or weight details.
            </p>
          </Note>
        </Section>

        <Section id="sheet" summary="Where your data lives and what you may change by hand.">
          <p>
            Everything is stored in your Google Sheet “Yog Sakshi Website”: one tab each for Bookings, Orders, Enquiries, Testimonials, FAQs, Blog, Instagram, Coupons, Page
            content, Settings and the change history. Uploaded photos are in the Drive folder “Yog Sakshi Website Uploads”.
          </p>
          <Bullets>
            <li>Use the admin panel for changes whenever you can: it checks your text and keeps the history for Undo.</li>
            <li>You may add your own extra columns, or re-order columns; the website keeps them.</li>
            <li>A change typed directly in the Sheet can take up to 10 minutes to appear on the website.</li>
          </Bullets>
          <Careful>
            <p>Do not delete or rename the tabs or the header row (row 1). Do not change the id column. Do not delete the uploads folder or move photos out of it.</p>
          </Careful>
        </Section>

        <Section id="good-to-know" summary="Answers to common questions.">
          <H3>I saved, but I do not see the change on the website</H3>
          <Bullets>
            <li>Refresh (reload) the website page. A page that was already open does not update by itself.</li>
            <li>For offer words or the offer strip, check that the offer is switched on (and inside its dates) in Pricing &amp; Offers.</li>
            <li>For the popup, check that it is switched on, has an image, and matches the Show choice. You may have already seen it in the last 24 hours.</li>
          </Bullets>
          <H3>My photo was refused</H3>
          <Bullets>
            <li>“This image has no transparent background”: the cut-outs and class icons need a PNG or WebP with no background.</li>
            <li>Photos must be JPEG, PNG or WebP and smaller than 40 MB.</li>
          </Bullets>
          <H3>My text is too long</H3>
          <p>Look at the counter under the box and make the text shorter. The limits keep the words from breaking the page layout.</p>
          <H3>I cannot sign in</H3>
          <Bullets>
            <li>Check the email and password. Passwords are case-sensitive.</li>
            <li>After 10 wrong tries you have to wait 15 minutes before trying again.</li>
            <li>If you forgot the password, change ADMIN_PASSWORD in Extensions → Apps Script → Project Settings → Script properties of your Google Sheet.</li>
          </Bullets>
          <H3>Things you cannot change here, and why</H3>
          <Bullets>
            <li>
              <B>Prices of past bookings</B>: clients keep what they paid for. Changes apply to new payments only.
            </li>
            <li>
              <B>Checkout form questions</B>: the answers are stored with each booking and printed in the emails, so the questions stay fixed.
            </li>
            <li>
              <B>Plan lengths</B> (1, 3 and 6 months) and “20 classes a month”.
            </li>
            <li>
              <B>Words made from the timetable</B>, such as class days and times. Change them in Class Schedule instead.
            </li>
            <li>
              <B>Razorpay keys and the studio inbox</B>: they are set in the Apps Script properties, not in the admin panel.
            </li>
          </Bullets>
        </Section>
      </div>
    </AdminPage>
  );
}
