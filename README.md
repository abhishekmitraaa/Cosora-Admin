# Cosora Admin

Internal admin panel for Cosora. Reads and writes the **same Supabase project as
`textile-spark-net`** — same database, same RLS.

This repo is a **UI layer**. It is not the access control. Every role gate that
matters is enforced by Postgres (RLS policies + `BEFORE` triggers) from
`textile-spark-net`'s `20260717130000` / `20260717130100` migrations. Hiding a
nav item here is a convenience so nobody is offered an action that will fail; it
stops nothing on its own.

---

## Running locally

```bash
npm install
cp .env.example .env     # fill in the two values below
npm run dev              # http://localhost:5174
```

### Environment variables

| Var | What |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL — the **same project** as textile-spark-net |
| `VITE_SUPABASE_ANON_KEY` | The project's anon/publishable key |

Anon key only, by design. There is no service-role key in this app: every request
carries the signed-in admin's JWT so RLS applies. The only privileged code is the
`admin-refund-payment` edge function, which runs server-side.

Sign in with an account that has an active row in `admin.admin_users` (grant it from the Admins
page or `admin-invite`, or directly as postgres). Its `admin_role` then decides which sections
render. Since admin-schema separation Phase 5c (2026-09-22) `profiles` has no admin columns.

```bash
npm run typecheck   # tsc --noEmit --skipLibCheck
npm run build
```

---

## How authorization actually works

Three layers, only the last two of which are real:

1. **`src/lib/roles.ts`** — decides which nav items and buttons render. **UX only.**
2. **RLS policies** — decide *which admin may write a row at all*.
3. **`BEFORE` triggers** — decide *which column may change* (`products.status`,
   `vendor_profiles.is_verified` / `account_status`, `advertisements.status`, and the
   moderation reason columns). Admin grants and roles are not a column any more. They live in
   `admin.admin_users`, and only the super_admin/service-role RPCs `admin_grant` / `admin_set_role` /
   `admin_revoke` change them.
   RLS cannot see "which column changed", so column gates are triggers.

### The one non-obvious thing: RLS denials are silent

An RLS policy **does not raise an error on UPDATE**. A row whose `USING` clause
fails is simply invisible, so the statement matches **zero rows** and PostgREST
returns success with no error. Only the triggers raise `42501` explicitly.

So `if (error) fail()` is **not** sufficient — without more, a blocked write
returns no error and the UI would report success while the database changed
nothing. Every mutation here therefore appends `.select()` and routes the result
through `assertWrote()` in `src/lib/supabase.ts`, which treats *zero rows* as a
denial. Keep that pattern for any new write. (INSERTs are fine either way: a
`WITH CHECK` violation does raise.)

| Role | Products | Videos | Vendors | Ads | Subscriptions | Reports | Admins |
|---|---|---|---|---|---|---|---|
| `super_admin` | write | write | write | write | write | read | **write** |
| `product_moderator` | write | write | – | – | – | read | – |
| `vendor_ops` | – | – | write | – | – | read | – |
| `ads_moderator` | – | – | – | write | – | read | – |
| `finance_admin` | – | – | – | – | write | read | – |
| `support` | read | read | read | read | read | read | – |
| `manager` | **write** (since 2026-10-07) | – | – | – | – | read | **write**, teammates in the team roles only |

`support` can additionally write the flagged-items log (`admin_flags`).

**Reads are role-gated in the database too** (admin completion Phase 11, 2026-10-02,
textile-spark-net `20261002064904_admin_least_privilege_reads`). Seven tables used to let every admin role
read every row. Each now names the roles whose section reads it, so a page opened by
another role gets no rows rather than someone else's data:

| Table | Admin roles that read it | Section |
|---|---|---|
| `vendor_documents`, `vendor_contracts` | `super_admin`, `vendor_ops`, `support` | Vendors |
| `subscription_invoices`, `vendor_subscriptions` | `super_admin`, `finance_admin`, `support` | Subscriptions |
| `ad_orders` | `super_admin`, `ads_moderator`, `finance_admin`, `support` | Ads (monitoring) |
| `certificate_orders` | `super_admin`, `finance_admin` | Certificates |
| `buyer_profiles` | `super_admin`, `support` (since Phase 1) | Accounts |
| `engagement_events` | `super_admin` | none (Live Activity reads it through `admin_live_activity()`) |

Reports, Payments, Customers, Leads, Live Activity and Support read across these tables
through SECURITY DEFINER functions with their own role checks, so they are unaffected. A
new page that selects one of these tables directly must be readable by the same roles, or
widen the policy in a migration on purpose.

The Phase-4 sections sit alongside these, and the difference in what is behind
them matters. `geography` reads the same `vendor_profiles` rows the Vendors table
lists, so its gate mirrors that one exactly and the database is already enforcing
it. The other Phase-4 sections started on a development-only seed and all read the
database now (Discounts was the last, in Phase 10), so their gates mirror an RPC or RLS
check like the rest.

| Role | Geography | Content | Payments | Certificates | Discounts | Customers | Live Activity |
|---|---|---|---|---|---|---|---|
| `super_admin` | read | **write** | **write** | **write** | **write** | read | read |
| `product_moderator` | – | – | – | – | – | – | read |
| `vendor_ops` | read | – | – | – | – | – | read |
| `ads_moderator` | – | – | – | – | – | – | read |
| `finance_admin` | – | – | **write** | – | **write** | read | read |
| `support` | read | – | read | – | – | read | read |

Ads → Monitoring is not a section: it is a second view inside `ads` and inherits
that gate unchanged. `certificates` should also be readable and writable by
`delivery_team`; that role does not exist in the `admin_role_type` enum yet, and
`roles.ts` says where to add it.

**Videos** (Video Closeups) is a sibling of Products, not a sub-tab: a different table
(`product_videos`) with its own RLS policies and its own BEFORE trigger
(`trg_product_videos_moderation`, which mirrors `enforce_products_moderation` clause for
clause). The two roles are identical because the same people moderate both. Note the one
thing the flagged-items log does **not** cover: `admin_flags_entity_type_check` allows
`('vendor','product','ad','conversation')` and **not `'video'`**, so the Videos screen has
no `<FlagLog />`. Adding one is a constraint migration, not a UI change.

### Vendor private fields (2026-09-28)

A vendor's PAN, owner email, phone, WhatsApp and street address (`address_line`, `area`,
`landmark`, `postal_code`) are private columns (admin completion Phase 4). Never select them
from `vendor_profiles`. Vendor detail reads them through `admin_vendor_private(ids)`, which
serves super_admin, vendor_ops, support and finance_admin and refuses any other role with
`42501`; the page then says the fields are private. GSTIN, CIN, owner name, city, state and
website stay ordinary columns. Once Phase 4b revokes the table-wide SELECT, a `select("*")` on
`vendor_profiles` fails.

### Chat moderation (Phase 3)

These are the sections where `support` is **not** read-only — reviewing chats is
the support role's job, so the database grants it writes here that it has
nowhere else. Every other role sees none of them.

| Role | Chats | Review queue | Keyword blocklist | Flag patterns | Block reasons | Accounts |
|---|---|---|---|---|---|---|
| `super_admin` | read | write | write | write | **write** | write |
| `support` | read | write | write | write | **read** | write |
| everyone else | – | – | – | – | – | – |

`chat_block_reasons` is the one split table: support **reads** it — it has to,
the reason picker is populated from it — but only a `super_admin` adds, edits or
deactivates an entry. `chat_block_reasons_select` grants
`admin_role() in ('support','super_admin')`; only insert/update/delete are
`super_admin`-only.

(`roles.ts` previously hid the Block reasons page from `support` entirely, on
the stated but incorrect grounds that support "may not even READ" the table.
Corrected — the page renders read-only for support instead.)

**Accounts** is suspension generalised off the vendor screen. Buyers get
suspended too, and `profiles.account_status` is one flag for both roles, so an
account with no chat history and no vendor profile used to be unreachable. All
three entry points — the Accounts page, the vendor screen, and the review
queue's block action — call the same `set_account_status()`; only `source`
and `conversation_review_id` differ.

Account and chat search go through `admin_profile_search()`, and participant and actor emails
through `admin_profile_emails()`. Clients can't select `profiles.email` or `profiles.phone`
since MPF-3 (2026-09-23), and both functions admit any active admin.

**There is exactly one `account_status`, and it is on `profiles`:**

| Column | Written by | Gated to | Audited |
|---|---|---|---|
| `profiles.account_status` | `set_account_status()` RPC only — a direct UPDATE is rejected by a BEFORE trigger | `super_admin`, `support` | yes, `account_suspensions` |

There *used* to be a second one, `vendor_profiles.account_status`, written by a
plain UPDATE and gated to `vendor_ops`. **It was DROPPED** by textile-spark-net's
migration `20260801095820`, which moved suspension to `profiles`: the same human
toggles between buyer and vendor, so a flag on the vendor row cannot stop them
messaging as a buyer.

This panel kept selecting and updating the dropped column for some time
afterwards. A PostgREST select naming a column that does not exist is a hard 400,
not a null — so Vendors, VendorDetail, **and** Products and Ads (both of which
resolve vendor badges through `lib/vendors.ts`, in the same `queryFn` as their
own list) failed to load outright. `lib/accounts.ts` is now the single reader,
and `vendor_profiles` has one admin field left: `is_verified`.

### FAQs (2026-09-23)

Since Help & Support P5 (2026-10-01): four surfaces (Buyer Help, **Seller Help**, Subscription, Seller
Registration), and each FAQ can store its own Hindi and Gujarati, edited in **Edit**
(`admin_faq_set_translations`, read by `admin_faq_translations`). Changing the English clears them in the
database. The buyer app shows a stored translation first and falls back to its catalogues.

`/faqs` edits `public.faqs`, the FAQ content on the buyer Help page (`/profile/help` and
`/help`), the vendor Subscription page, and the seller landing page (`/seller`). It's the
panel's first real content editor; Site content followed on 2026-09-29.

| Role | FAQs |
|---|---|
| `super_admin` | **write** (add, edit, reorder, deactivate, delete) |
| `support` | **write** (the same; since 2026-09-24) |
| everyone else | – (no nav entry; the RPCs refuse with 42501) |

- Every write is an `admin_faq_*` RPC (SECURITY DEFINER, gated inside the function).
  Clients can read active rows, anon included, but have no write grant on the table.
- Clients can't read `created_by` either (a column grant), because it names the admin who
  wrote the row. The page gets creator names through `admin_faq_list()`.
- Support has written since 2026-09-24 (My Profile Phase 22; textile-spark-net migration
  `20260924170736`). Changing who writes means changing the four write RPCs' gates **and**
  `SECTION_WRITE.faqs` here; either alone is wrong.
- Every add, edit, reorder, deactivation and delete is in the **Admin Log** (below), with the
  text before and after (since 2026-09-25, MPF-26). The FAQ table's "Updated" column still
  shows the creator; the Admin Log shows who changed what.
- **Changes reach the live pages within about a minute, not instantly** (since 2026-09-24,
  My Profile Phase 23). Every write rebuilds a JSON snapshot per surface on the Storage CDN,
  which the site reads first. Measured: the edge has the new file everywhere ~47 s after the
  save. If a snapshot can't be read, the site reads the table directly.

---

### Admin Log (2026-09-25)

Since 2026-10-13 the Admin Log also has an **Activity** tab: the pages and records each admin opened
(`admin.activity_views`, written by `admin_activity_record()` from `src/lib/activity.ts`), for super admins and
managers. Page visits are deleted after 180 days by the daily `admin-activity-prune` job; the log of changes is
untouched and stays append-only. `/review-reports` (super admin, support) is the queue of reviews that buyers or
sellers reported. The **Delivery team** role sees Certificates only.

Since 2026-12-17 every alert is on **`/alerts`** (Mitra: "make a seperate alerts option and all the alerts should
come there"), not above every page: the system alerts sent to the person (embedding pipeline, billing incidents) with
Unread / All tabs and Mark as read, and, for requirement reviewers, requirements waiting too long. The sidebar's
Alerts entry (and a bell in the phone's top bar) carries the count. The **Tech team** role (`tech_team`, a team role a
manager may give) gets every system alert and reads Alerts and System Health (buyer repo migrations 20261217120000
and 20261217120100).

`/admin-log` lists every change an admin makes in the panel, every sign-in and sign-out, and
the invite and refund edge functions' actions, newest first, with IST date and time and the
changed fields before → after. Filters: admin, area, action, date range.

| Role | Admin Log |
|---|---|
| `super_admin` | read |
| `manager` | read (plus Admins, for teammates, and Reports and Live Activity) |
| everyone else | – (no nav entry; the RPCs refuse with 42501) |

- The database writes it, not this app (textile-spark-net migration `20260925174031`):
  - `trg_admin_audit` on each table the panel writes records the admin from the JWT,
    whichever page or RPC made the change;
  - `admin_audit_session()` records sign-in (`Login.tsx`) and sign-out
    (`useAdminSession`);
  - `admin-invite` and `admin-refund-payment` call `admin_audit_record()`.
- Append-only: no client can write it, and a trigger refuses UPDATE and DELETE for everyone.
- **Staff are told it exists** (2026-10-11): the sign-in page and "Choose your password" (a new staff member's
  first screen) show `ACTIVITY_NOTICE` from `src/lib/activityNotice.ts`, which says exactly what is recorded.
  Pages visited and records opened are not recorded yet; when that ships, the wording changes in the same release.
- **A new page that writes a new table** needs `trg_admin_audit` on that table, or its
  changes won't appear. Counters and derived columns are excluded on purpose.
- **Manager** (`manager`, textile-spark-net migration `20260925173658`) is granted on the
  Admins page like any role. Since 2026-09-26 (migration `20260925210601`) a manager adds,
  changes and removes teammates in the five team roles (`TEAM_ROLES` in `roles.ts`), and
  nothing else: not a super admin, another manager or their own access.

---

### Support (2026-09-30; live 2026-10-01, rollout Off)

Since Help & Support P6 (2026-10-01): the Fraud board ends with **Confirmed fraud**, the lasting record of
each report decided as fraud (`admin_fraud_findings()`). It outlives the report, which is deleted a year after
filing by the support sweep.

Answers what buyers and vendors send from Help: chats, callback requests, fraud reports
and app feedback. The plan and its decisions are in textile-spark-net
`documentation/help-feature-plan.md`. The data is `public.support_*`, read and written
only through `admin_support_*` functions (textile-spark-net migrations `20260930212818`,
`20260930213143` and `20260930213451`, applied 2026-10-01). Chats and callbacks follow the
rollout (Off until a super admin opens it in Support settings). Fraud reports and app feedback
don't: since 2026-10-16 every signed-in buyer and seller can send them, so the Fraud and Feedback
boards receive them whatever the rollout (textile-spark-net migration `20261016100000`).

| Route | Page | What it does |
|---|---|---|
| `/support` | `Support.tsx` (default) | Inbox: views, filters, the waiting count, live updates |
| `/support/callbacks` | `SupportCallbacks` | Callback requests, with the call window and attempts |
| `/support/fraud` | `SupportFraud` | Fraud reports (restricted) |
| `/support/feedback` | `SupportFeedback` | Bug reports and ideas |
| `/support/:ticketNo` | `SupportTicket.tsx` | One request: thread, reply or internal note, files, status, the requester, context, history |
| `/support/settings` | `SupportSettings.tsx` | Rollout, test accounts, hours, holidays, contact details, topics |
| `/faqs` → Quick Guides | `components/HelpGuides.tsx` | The Help page's step-by-step guides (en, hi, gu) |

| Role | Support | Support settings | Quick Guides |
|---|---|---|---|
| `super_admin` | read, act | read, change | read, edit |
| `support` | read, act | read | read, edit |
| `manager` | read | read | – |
| everyone else | – | – | – |

- **The database is the gate.** `admin.support_can_read()` / `support_can_write()` in the
  functions, mirrored by `support` and `support-settings` in `roles.ts`. Change both together.
- **The requester sees "Cosora Support"**, never a name. Internal notes never reach them;
  RLS guarantees it, not this app.
- **Phone numbers are masked.** Reveal calls `admin_support_reveal_contact()`, which writes a
  `reveal_contact` row to the Admin Log before returning the number.
- **"Phone number not verified"** (2026-10-16) shows in the Requester panel when the account was
  created through the test sign-in code, which accepts any 6 digits: the person may not own that
  number. `admin_support_get()` returns it as `requester.phone_unverified` (textile-spark-net
  migration `20261016120000`). It stops mattering once real SMS sign-in replaces the test code.
- **Files:** `lib/support.ts` `uploadStaffFile()` reserves a path, uploads to the private
  `support-attachments` bucket, then calls the `support-attachment-verify` edge function,
  which checks the file's first bytes and the type storage serves it as. It returns only
  once the file is `clean`, because the database sends nothing else. Links are signed for
  5 minutes: opening a photo or PDF signs a fresh one, and audio re-signs on play. PDFs
  download; they never render in the panel.
- **Live updates:** `useSupportRealtime()` subscribes to `support_tickets`,
  `support_ticket_staff` and `support_messages` with a topic of its own per mount, and
  treats every event as "refetch". The nav count polls every 60 s instead, so the rail
  holds no socket.
- **Rollout starts Off.** The inbox says so, and links to Support settings.
- A Support-role admin lands on `/support`; other roles land where they did.

## Phase-4 sections

Nine additions. Eight read real rows; Discounts still renders a development-only
fixture (admin completion Phase 10).

| Section | Data | `SECTION_READ` | `SECTION_WRITE` |
|---|---|---|---|
| Ads → Monitoring | **real** | *(inherits `ads`)* | *(inherits `ads`)* |
| `geography` | **real** | `super_admin`, `vendor_ops`, `support` | none |
| `system-health` | **real**: embedding-pipeline history, refused analytics events, and (since 2026-09-27) every scheduled job's last run via `admin_cron_status()` | `super_admin`, `vendor_ops` | none |
| `content` | **real** since 2026-09-29: vendor-dashboard banners and the buyer site's theme (`admin_site_*`) | `super_admin` (the RPCs refuse anyone else) | `super_admin` |
| `payments` | **real** since 2026-09-28: `admin_payments_ledger()` / `admin_payments_summary()` | `super_admin`, `finance_admin`, `support` (the RPCs refuse anyone else) | `super_admin`, `finance_admin` (nothing on the page writes) |
| `certificates` | **real**: `certificate_orders` and the `certificate_*` RPCs | `super_admin`, `finance_admin` *(see below)* | `super_admin`, `finance_admin` *(see below)* |
| `discounts` | **real** since 2026-09-29: the `admin_discount_*` RPCs | `super_admin`, `finance_admin` (the RPCs refuse anyone else) | `super_admin`, `finance_admin` |
| `customers` | **real** since 2026-09-28: `admin_customer_list()`, `admin_customer_segment_counts()`, tags | `super_admin`, `support`, `finance_admin` | `super_admin`, `support` (tags only; the RPCs refuse anyone else) |
| `traction` | **real** since 2026-09-28: `admin_live_activity()`, plus links to Microsoft Clarity | all roles | none |

### Ads monitoring: what this schema can and cannot tell you

`src/lib/adsAnalytics.ts` carries the long version. Two of the three figures the
brief asked for do not exist:

- **There is no running spend, and it cannot be derived from delivery.** Cosora
  ads are not auction-priced. `razorpay-create-order` charges
  `AD_PRICE[placement] × days × items` up front, a flat rupee rate per placement
  per day. There is no CPM, no CPC and no per-impression cost anywhere in the
  codebase, so `impressions × rate` is not a spend figure, it is a made-up one.
  An impression costs the vendor nothing: they already paid for the slot.

  `advertisements.daily_budget` **looks like a cap and is not one.** It is
  written once by `razorpay-verify-payment` as `prepaidTotal / days`, a *display*
  figure derived from money that already moved. Nothing decrements it, no trigger
  checks it, and delivery does not stop when it is "used up" — `active_ads`
  filters on status alone.

  So "booked today" on that screen is **revenue** from paid `ad_orders`
  (remember: `ad_orders.amount` is **paise**), and the bars are a **schedule
  burn-down** of a prepaid campaign. Both are labelled as exactly that on screen,
  with the reason stated above the fold.

- **There is no conversions column.** `advertisements` has `impressions` and
  `clicks` and nothing else, and no table links a campaign to an RFQ, a quote or
  an order. A "clicks with zero conversions" ratio is not computable. The flags
  report served-and-never-clicked and served-and-effectively-ignored instead, and
  the panel says plainly that those are not conversion metrics.

- **`ad_orders` cannot be joined to `advertisements`.** The order carries a
  `spec` JSON; the rows it produced carry no order id. Revenue is therefore
  reported at platform level only, never per campaign.

CTR of a campaign with zero impressions is `null`, not `0%` — a campaign never
served and a campaign served ten thousand times and ignored are opposite
problems, and unmeasured vendors sort *last* rather than beside genuinely poor
ones.

### Geography: how a vendor gets a coordinate

MapLibre GL 5 with OpenStreetMap raster tiles and no API key. (Google's Maps
JavaScript Heatmap Layer is deprecated and unavailable, so it was not an option
regardless of preference. Set `VITE_MAP_STYLE_URL` to use a keyed vector style
instead; nothing else changes.)

`vendor_profiles` stores `city` and `state` as free text and has no latitude,
longitude or PIN centroid, and there is no geocoder wired into this project. So
`src/lib/geo.ts` resolves the text against a static gazetteer of India's textile
clusters and metros, in three tiers, **and the tier is reported**:

| Tier | Meaning |
|---|---|
| `city` | The city matched. The point is where the city is. |
| `state` | Only the state matched, so the vendor sits on the **state centroid**. Marked `approximate` on screen: a cluster in open scrub is this fallback, not a finding. |
| unplaced | Neither matched. Counted and listed by name, **never dropped** — "we could not read the address" must not look like "nobody is there". |

Adding a missing town is two lines in `geo.ts`. The unplaced table is the signal
for which.

This is the only lazily-loaded route in the app: maplibre is roughly a third of
the JavaScript and three of six roles cannot see the section.

### Dev-seed data: gone, and the rule if it comes back

No screen reads dev-seed data: Discounts was the last (admin completion Phase 10,
2026-09-29), and `src/lib/devSeed/` and `<DevSeedBanner>` were deleted in Phase 11
(2026-10-02). If a fixture is ever needed again, the project's "no mock data in
production" rule applies: seed it in a development build only, `[]` in a production one,
with a visible banner on the screen. **Put the `import.meta.env.DEV` check at the
declaration site**, not inside a shared helper: with the check only in the helper, Rollup
inlined three of five call sites and kept the other two, and fixtures shipped in the
production bundle. Then build and grep `dist/` for a fixture string; the count must be 0.

### Certificates is built on an unconfirmed decision

⚠ **Pending Andy's confirmation.** The screen assumes the verification
certificate is a *physical printed article that gets couriered*: the print step,
the courier, the tracking number, the delivery address and the returned tab all
follow from that. If it is a digital badge, the tabs collapse to issued/revoked
and most of the screen comes out. Said on the screen itself, not just here.

What exists today is only the purchase: `verifiedCertificate` is a real ₹199 ad
placement and buying it grants a time-bound seal via `ad_verified_until`. No
certificate row, status, address snapshot or tracking number is modelled
anywhere.

**`delivery_team` does not exist in the `admin_role_type` enum**, so the section
is gated to `super_admin` alone. Naming a role nobody can hold would be worse
than the narrow gate. `roles.ts` carries the note on exactly where to add it in
both maps once Phase 2 creates it.

### Payments: one ledger, from the database (2026-09-28)

`admin_payments_ledger()` and `admin_payments_summary()` (textile-spark-net migration
`20260928043917`, admin completion Phase 5) read `admin.payment_entries`, a view with one row
per money movement:

| Row | From | Amount |
|---|---|---|
| Subscription payment | `subscription_invoices` | rupees ×100, net + GST |
| Refund (negative) | the invoice's refund columns | `refunded_amount`, already paise |
| Unfinished checkout | `subscription_payment_orders` (`created`/`failed`) | paise, GST included |
| Ad or certificate order | `ad_orders` | paise, no GST line |

- **Every amount arrives in paise.** The page only formats (`lib/money.ts`); it never
  multiplies.
- **One status vocabulary:** paid, pending, abandoned (a checkout unpaid for 24 hours),
  failed, review (an ad order paid but not fulfilled) and refunded.
- **Filters, search and paging run in the database.** Paging is keyset on
  `(occurred_at, entry_key)`, 50 rows at a time. Search is literal text over the vendor's
  name, the reference and the Razorpay id. Dates are IST days.
- **The totals describe exactly the filtered rows,** on Reports' definitions (paid invoices
  by `created_at`, paid ad orders by `paid_at`), so the two pages agree over the same window.
  Harness `09` in textile-spark-net checks that.
- **Paid rows with no Razorpay payment id** (demo-mode activations) are totalled and called
  out, as on Reports.
- **The Latest strip is polling, not a push.** It asks again every 30 seconds, pauses while
  the tab is hidden, and says when it last asked. It doesn't animate: a ticker reads as
  money arriving right now.

### Customers: a summary refreshed on demand (2026-09-28)

`admin_customer_list()`, `admin_customer_segment_counts()` and the tag RPCs (textile-spark-net
migration `20260928070410`, admin completion Phase 6) read `admin.customer_summary`.
- **The summary** is a materialized view with one row per account that isn't deleted and
  isn't active Cosora staff. It holds joined and last-active times (sign-in, message, RFQ,
  quote), an interaction count, and lifetime spend in paise (paid subscriptions with GST and
  ad orders, less refunds).
- **Refresh:** the page calls `admin_customer_refresh()` on open, and the button calls it too.
  The database rebuilds the view at most once every 10 minutes (concurrently, one at a time)
  and otherwise answers with the current data's time, which the header shows. There is no
  scheduled job.
- **Segments** are computed at read time from the stored times (`admin.customer_rows`), so
  "active" or "at risk" is never out of date between refreshes. The rules are written on the
  page, and `lib/customers.ts` carries the same sentences.
- **Tags** (`admin.customer_tags`, `admin.profile_tags`) are live tables, and every change is
  in the Admin Log. super_admin and support add, apply, remove and delete them.
- A phone sign-in account's placeholder email shows as "Phone sign-in".

### Products: remove and flag with managed reasons (2026-10-07)

textile-spark-net migration `20261007160000_product_moderation`, design
`documentation/product-moderation-design-2026-10-07.md` there.
- **Remove** (super_admin, product_moderator, manager): a final takedown. **Flag** (same roles, live listings): hidden and
  back in the queue until approved, rejected or removed. Both open `ProductModerationDialog`, where **a reason from the
  managed list is required and picked in the dialog**, with optional details for the vendor and a preview of the notice.
- **Reinstate** (super_admin, manager, with a note): the listing goes back to the vendor's drafts.
- **Removed** tab, a flagged badge in the queue, and each listing's moderation history (`admin_product_moderation_history`).
  Tabs page 50 at a time.
- **`/moderation-reasons`** (`ModerationReasons.tsx`): super_admin and manager add, edit, switch off and reorder; product
  moderators read. Reasons are never deleted.
- Every action notifies the vendor and is in the Admin Log with its reason. The page never writes the removal or flag
  columns: `trg_products_moderation_guard` refuses that for every browser client.
- A `'product'` note in the flagged-items log needs one of the three moderation roles; support reads.

### Leads: the RFQ pipeline (2026-09-28)

`/leads` (section `leads`: super_admin, vendor_ops, product_moderator, support; read-only for
all) reads `admin_leads_list()`, `admin_leads_summary()` and `admin_lead_detail()`
(textile-spark-net migration `20260928071643`, admin completion Phase 7).
- **One stage per RFQ, from `admin.lead_rows`:** new, unanswered (overdue at 48 hours without
  a quote), quoted, won, closed. A direct RFQ is marked.
- **The numbers:**
  - what's waiting for a first quote and what's overdue, across every open RFQ;
  - over a chosen window: the median time to a first quote, and the share answered within
    24 hours (of RFQs at least a day old).
- **Paging and links:** the list pages by keyset, 50 at a time. The buyer's name links to
  Accounts, which opens pre-searched from `?q=` (the account id), and the vendor links to its
  detail page.

### Site content (2026-09-29)

`/content` (section `content`, super_admin only) edits two things through `lib/siteContent.ts`
and the `admin_site_*` RPCs (textile-spark-net migration `20260928195051`, admin completion Phase 9).
- **Vendor dashboard banners** (Mitra: none on the buyer side): add, edit, reorder, turn on and off,
  schedule and delete. The destination must be a path on cosora.in. An image (JPEG only since
  2026-10-16, up to 2 MB) is uploaded to `site-content/banners/` only when the banner is saved; a refused save
  removes it, and a replaced or deleted banner's image is deleted after the row.
- **Theme:** the buyer site's five brand colours and two fonts. The page shows the WCAG contrast of
  text on white and of white on each accent, and blocks a save below 4.5:1 and 3:1, as the database
  does. "Revert to saved" and "Cosora defaults".

Both reach the site in about a minute (the `site-config` snapshot). Both tables are in the Admin Log.

### Pictures are JPEG only (2026-10-16)

Every picture input (banners, category pictures, blog images, support replies) takes JPEG only, through
`lib/jpeg.ts` (`JPEG_ACCEPT` for the picker, `assertJpeg()` checks the type and the file's first bytes). The database
agrees: the `site-content` bucket accepts `image/jpeg` only and its upload policies want a .jpg/.jpeg name, and
`admin_support_prepare_upload()` refuses another picture type (textile-spark-net migration `20261016100000`).
Pictures stored before as PNG or WebP still show and can be removed.

### Requirement review (2026-10-17; live 2026-10-17)

A buyer's open requirement (Post Your Requirement, Quick Quote) waits for review before any seller sees it.
`/requirement-review` (section `rfq-review`: super_admin, product_moderator, manager) lists them oldest first with
how long each has waited (buyers are told it usually takes 3–5 minutes) and refreshes every 30 seconds; the
navigation shows the count. **Approve** puts it live for sellers (and runs their alerts); **Not approve** needs one
of the reasons, whose message the buyer reads, plus an optional note. The buyer is notified either way.
`/requirement-reasons` (written by managers and super admins): no delete, a retired reason is made inactive.
RPCs `admin_rfq_submissions`, `admin_rfq_pending_count`, `admin_rfq_review`, `admin_rfq_review_reasons`,
`admin_rfq_review_reason_save` (textile-spark-net migration `20261017140000`); `lib/rfqReview.ts`.

### Category pictures (2026-10-14)

`/category-pictures` (section `category-images`, super_admin and manager) sets the picture of each Categories-page
banner and sub-category tile; since 2026-10-17 a tile is that category's picture on every page (New Arrivals' tiles,
sellers' stores, Trends), and New Arrivals has no slots of its own, through `lib/categoryImages.ts`
and `admin_category_images()` / `admin_category_image_set()` (textile-spark-net migration `20261014090000`). A slot
with no picture shows the buyer app's default; "Use default" puts it back. Pictures are JPEG, resized and
re-encoded as JPEG in the browser, and stored in `site-content/categories/`. Changes reach the site in about a minute and are in the Admin Log.

### New Arrivals carousel (2026-10-14)

`/new-arrivals-carousel` (section `hero-slides`, super_admin and manager) picks the live listings in the carousel at
the top of the buyer's New Arrivals page, through `lib/heroSlides.ts` and `admin_hero_slides()` /
`admin_hero_slides_save()` (textile-spark-net migration `20261014150000`). Up to 12, in order, each with an optional
start and end; the list is saved whole. Search is `feed_products` (live listings only, by listing or seller name). A
pick that stops being live stays in the list, marked, and the site skips it; with nothing picked the site shows the
most popular live listings. Changes reach the site in about a minute and are in the Admin Log.

### Discounts (2026-09-29)

`/discounts` (section `discounts`, super_admin and finance_admin) manages codes through `lib/discounts.ts`
and the `admin_discount_*` RPCs (textile-spark-net migrations `20260929080502` and `20260929084703`, admin
completion Phase 10). Only vendors pay Cosora, so a code discounts a **subscription plan** (optionally only
some plans), an **ad campaign's lines**, or the **Verified Certificate** line.
- **The page never prices anything.** When a vendor checks out, the payment functions price the order and
  the database decides what the code takes off, holding one use for that order under the code's row lock.
  That is why the old fixture had no "apply" button and this page still doesn't.
- **Each row says why a code does or doesn't work now:** live, scheduled, expired, used up (paid uses plus
  checkouts holding one reach the cap), or off. "Uses" lists every order that carried it: paid, in
  checkout, replaced, or abandoned.
- **Once a code has a confirmed use,** its text, discount and target are fixed (the database refuses the
  edit; the form disables them). Dates, caps, the per-vendor limit, the note and on/off can change; the
  cap can't go below the uses made.
- **Dates are India days:** a code starts at 00:00 IST on its first day and runs to the end of its last.
- The form sends the full state; the save function reads a missing field as "none" (no cap, no end, every
  plan, no note).
- Both tables are in the Admin Log. The Payments ledger shows each row's discount.

### The 7-day money-back guarantee (2026-10-02; built, not live)

The Subscription FAQ promises first-time subscribers a full refund within 7 days. A seller asks on the
buyer app's `/subscription`; the request appears in a panel on `/subscriptions`
(`RefundGuaranteePanel.tsx`, textile-spark-net migration `20261002100100`).
- **Refund first, then close.** Each payment in the request has Refund (`admin-refund-payment`, Razorpay).
  "Close and end the plan" (`admin_refund_guarantee_close`, super_admin and finance_admin) is refused until
  every one has a Razorpay refund id; then the subscription is cancelled and the seller is told.
- **Only money taken through Razorpay is offered**, so nothing appears while checkouts run in demo mode, and
  refunds can't run here until the Razorpay keys are set (Status per part, row 6).
- Plan changes are priced in the database (`admin.subscription_quote`): an upgrade credits the unused part of
  what's paid; a downgrade is paid now and shows as scheduled under the current period.

### Feature switches and billing details (2026-10-08; built, not live)

- **Feature switches** (`/feature-flags`): `admin_feature_flags()` lists each switch with the accounts it is on for;
  `admin_feature_flag_set()` changes one (super_admin only, reason required, Admin Log). A switch is on for everyone or
  for listed accounts only. Switches are created by the migration that ships the code reading them, so this page
  never adds one. The first is `subscription_checkout`: plan checkouts are closed except for listed accounts while
  Razorpay is in test mode.
- **Billing details** (`/billing-details`): `admin_billing_entity()` / `admin_billing_entity_save()` (super_admin,
  finance_admin, reason required). The form checks the GSTIN's checksum, that it starts with the chosen state's GST
  code and that its PAN matches, the same rules the table enforces. Invoices issued from subscriptions P1 freeze these
  details at issue.

### Billing incidents and invoice documents (2026-10-08; built, not live)

- **Billing incidents** (panel on `/subscriptions`, `BillingIncidentsPanel.tsx`): opened by the payment functions
  through `admin.billing_incident_open()`, which also rings the bell for active super and finance admins. Kinds: a paid
  order whose plan couldn't be activated (change the plan by hand or refund it), a receipt issued for a live payment
  before Cosora's billing details were set (issue the tax invoice), a disputed payment (answer it in Razorpay's
  dashboard). `admin_billing_incidents()` reads (super_admin, finance_admin, support); `admin_billing_incident_resolve()`
  closes one with a note (super_admin, finance_admin; the note is the Admin Log reason). "Show resolved" lists closed
  ones with who closed them.
- **Invoices are documents now:** each shows its type (tax invoice, receipt, test, demo) and its total to the paisa.
  An issued invoice can't be edited or deleted from this panel or any browser; a processed refund issues a credit note
  (`subscription_credit_notes`). **PDF** opens the stored PDF (`invoice-render` draws it once into the private
  `invoices` bucket; the link is signed for 5 minutes with your own session).

### Account managers (2026-10-09; built, not live)

**My vendors** is the account managers' workspace: the Silver, Gold and VIP sellers each looks after, their messages
and call requests, and for VIP the sales concierge and the monthly review. Super admins and managers see every seller
and name who looks after each; an account manager sees the sellers named for them and the shared team. The support
inbox puts Gold and VIP sellers' waiting requests first and shows when the first reply is due. The switch is
"Account managers and priority support" on **Feature switches**.

### The CRM (2026-10-09; built, not live)

Silver, Gold and VIP sellers keep a CRM of the buyers they work with; Gold and VIP also get its analytics and
WhatsApp follow-up reminders. It is the seller's own: staff can't read it here. The switch is "CRM" on **Feature
switches**.

### Overseas requirements (2026-10-09; built, not live)

A requirement from a buyer outside India is visible only to Gold and VIP sellers; VIP sees it first for 24 hours
when a VIP seller lists in its category. Staff read every requirement as before. On **Leads**, a requirement's
detail says "overseas · <country>" and, during the head start, until when only VIP sellers see it. The switch is
"Overseas requirements" on **Feature switches**: it marks a requirement only when it lists the buyer.

### Lead alerts (2026-10-09; built, not live)

Vendors are told when a buyer posts a requirement that suits them, by their plan's channels (textile-spark-net's
subscriptions P6): Basic a daily email summary; Silver the bell and the summary; Gold and VIP the bell, email and
WhatsApp as it happens, VIP first. Free vendors see the same leads, untold.
- **Leads → Lead alerts panel:** the last 7 days. "Held" says why an alert didn't go out as it happened: the plan's
  channel is the daily summary, the vendor's hourly limit or quiet hours, or the vendor turned instant alerts off.
  "Not matched yet" with an error means the matching failed for a requirement; it was still posted and the daily
  run retries.
- **Feature switches → Lead alerts:** list test accounts first. Email also needs "Email, WhatsApp and SMS delivery"
  to list the vendor.
- The daily summary needs its scheduled job (`lead-alert-digest`); WhatsApp needs Meta to approve the
  `new_lead_alert` template. Until then vendors see those channels as "Starting soon".

### Ad reach by state (2026-10-09; built, not live)

A campaign reaches the states its vendor chose, as far as their plan allows (textile-spark-net's subscriptions P5):
one state on Basic, four on Silver, any on Gold and VIP, and on VIP also countries outside India.
- **Ads → review queue → "Show creative, targeting and history":** "Target states" lists the state codes, or says
  "All of India" when none were chosen; "Countries outside India" lists any. Older campaigns still show "Target
  cities".
- **Who sees it:** a buyer known to be in another state doesn't; a buyer whose state Cosora doesn't know does. The
  plan's limit was applied when the campaign was made, so a reviewer doesn't need to count states.
- **Feature switches → Ad reach by state:** list test accounts first. Off, a vendor's new campaigns keep the older
  city targeting.

### Reminders, grace days and paused listings (2026-10-08; built, not live)

A plan now ends in three steps for vendors the `subscription_lifecycle` switch allows (textile-spark-net's
subscriptions P4): reminders before the end, 7 grace days after it in which the plan still works in full, then the
lapse to Free. Listings over a plan's limit are **paused** (hidden from buyers, not deleted), never removed.
- **Products → Paused (plan limit):** what is paused, and for which vendor. There is no Approve: the listing comes
  back when the vendor's plan allows it, or when the vendor chooses it over another. Reject still works.
- **Subscriptions:** "period over, in its grace days" under an active plan's status. Cancelling a plan, or moving it
  to one that allows fewer listings, pauses the listings over the new limit; the vendor is told.
- **Vendors / Vendor detail:** the plan's seal date includes the grace days.
- **Feature switches → Reminders, grace days and paused listings:** list test accounts first. Off, a plan lapses
  at its end, nobody is reminded and nothing is paused.
- The grace length is `admin.billing_settings.grace_days` (7; there is no screen for it yet).

### Autopay (2026-10-08; built, not live)

Vendors can renew a plan automatically through a Razorpay mandate (textile-spark-net's subscriptions P3), where the
`subscription_autopay` switch allows it. This panel shows it in three places:
- **Subscriptions → Autopay column:** on while the vendor's mandate is set up, active or retrying a failed charge
  (`vendor_subscriptions.auto_renew`, which now means only this).
- **Billing incidents:** "autopay_cancel_failed" (a plan change made a new mandate and Razorpay wouldn't cancel the
  old one: cancel it in Razorpay's dashboard, or the vendor may be charged twice) and "autopay_amount_mismatch" (a
  charge that wasn't the plan's amount; the plan was still renewed).
- **Feature switches → Autopay:** list test accounts first, then turn it on for everyone.

A plan's period never depends on Razorpay's status: when autopay stops, the plan runs to the end of what was paid for.

### Notification delivery (2026-10-08; built, not live)

A panel on `/system-health` (`NotificationDeliveryPanel.tsx`) for the outbox that email (Resend), WhatsApp (Meta) and
SMS (provider not chosen yet) go out from. `admin_notification_health()` (super_admin, vendor_ops, the page's roles)
gives, per channel: whether `notification-dispatch`'s secrets configure it (as of its last run), messages due,
waiting to retry and being sent, and the last 24 hours' sent, failed and skipped; plus the 20 latest failures and
skips with the provider's words and masked addresses. A channel that isn't configured skips its messages rather than
holding them. "Messages have been due for over 5 minutes" means the `notification-dispatch` job isn't running.
**Send a test** (super_admin, `admin_notification_test()`) queues a message to your own address on that channel, five
an hour; it goes out on the dispatcher's next run.

### Trending searches (2026-10-18; built, not live)

Insight › Trending searches (`/trending-searches`) shows what the buyer's /search lists under "Trending": the terms
and categories computed every night at 00:10 India time from searches on Cosora (textile-spark-net migration
`20261018120000_search_trends`). The buyer site gets words only; this page shows the visitors and visitor-days
behind each. A typed term is listed only once 3 different visitors searched it in the window (yesterday, widening to
7 then 30 days when fewer than 5 terms qualify); staff searches don't count; phone numbers, emails and links never
appear.

- `admin_search_trends()`: super admins, support and managers. `admin_search_trend_hide(term, reason)` /
  `admin_search_trend_unhide(term, reason)`: super admins and support. A hide covers the term in any case or spacing,
  and a category of the same name; it recomputes the list at once and reaches the site in about a minute.
- Who sees the list is the `search_trending` switch (Feature switches): off, listed accounts, or everyone. Typed
  terms also need `search_trending_terms`, which is off for now (Mitra, 2026-10-18: categories only): buyers see the
  categories, and the page says the terms aren't public.

### Live Activity (2026-09-28)

`/traction` (section `traction`: every role, read-only) reads `admin_live_activity(minutes)`
through `lib/liveActivity.ts` (textile-spark-net migration `20260928145827`, admin completion
Phase 8). The figures are Cosora's own, from the buyer site's event log (`engagement_events`):
- visitors in the last 5 minutes and over a chosen window (15 minutes to 24 hours), signed in
  and guest;
- events per minute for the last hour, and events by type;
- the most-viewed products, the busiest sellers (buyer actions, impressions left out), and
  searches made by at least 3 different visitors (a rarer one could identify its author).

It asks again every 30 seconds and pauses while the tab is hidden. A seller links to its detail
page only for roles that can open it.

**Recordings and heatmaps are Microsoft Clarity's**, by link: Clarity's dashboard refuses to
load in a frame and sits behind a Microsoft sign-in. With `VITE_CLARITY_PROJECT_ID` set, the page
links straight to Cosora's dashboard, recordings and heatmaps; without it, it says Clarity isn't
connected. The buyer site loads Clarity only when the same variable is set in its Vercel project
(textile-spark-net `src/lib/analytics/clarity.ts`, with sensitive screens masked). One analytics
tool, not two: two scripts would mean two sets of numbers that disagree and twice the weight on
mobile connections.

---

## The design system

One token set, two modes, and no page defines a colour.

`src/index.css` holds every colour as a CSS variable containing an `R G B`
triplet; `tailwind.config.js` reads them through
`rgb(var(--token) / <alpha-value>)` so `bg-surface/70` still works. Dark mode is
that same set redefined once, under both `[data-theme="dark"]` and
`prefers-color-scheme`, so no component carries a `dark:` variant and the two
modes cannot drift apart.

Before this, half the screens wrote `text-slate-600` and the other half wrote
`text-ink-muted`. That is the whole reason the app could not have a dark mode,
and `scripts/copy-audit.mjs` now fails on any raw Tailwind palette colour.

### The rules

| Lock | Rule |
|---|---|
| **One accent** | Near-black in light, near-white in dark. The same `brand` token: a near-black accent is invisible on a near-black ground. Status tones are *state*, never accent, and never decoration. |
| **One radius scale** | 4 dots / 6 badges / 8 controls / 12 containers / 16 overlays. Documented in `tailwind.config.js`. No pill buttons. |
| **One type scale** | 11 / 12 / 14 / 15 / 16 / 24 / 28, named `2xs`, `xs`, `sm`, `section`, `base`, `title`, `metric`. Arbitrary sizes fail the copy audit. |
| **No pure black or white** | `#fcfcfd` and `#0e0e11` are the extremes. Pure values flatten depth. |
| **WCAG AA everywhere** | Measured, not claimed. See below. |

### Theme control

Light / Dark / **System**, in the rail footer. Three states, not two: an admin
who has never touched it follows their OS, and one who explicitly picked Light
keeps Light on a machine that goes dark at 18:00. "System" *removes* the
attribute rather than setting one, so the media query decides and no listener is
needed. `initTheme()` runs in `main.tsx` before React renders, so a dark-mode
admin never sees a frame of light chrome.

Recharts and MapLibre take colours as strings and cannot read a class, so they
call `tokenColor()` (`src/lib/theme.ts`), which reads the live computed value of
the same variable. That is deliberate: hardcoding a second palette for charts is
exactly how the light and dark modes drift apart.

### Contrast is measured

```bash
npm run build && npx vite preview --port 4174
node scripts/theme-contrast-check.mjs   # 91 checks, both modes
```

It walks every token in both modes (failing on any the dark block forgot, which
otherwise silently inherits the light value), then computes the real ratio for
every foreground/background pair the app actually uses. It found four genuine
failures on its first run, all fixed rather than waived:

- `ink-faint` was **4.27:1** on the page ground, and it is the colour of every
  `<dt>` label in the app.
- The caution status dot was **2.87:1**, under the 3:1 WCAG asks of a non-text
  indicator.
- Input and outline-button borders were **1.3:1**. `line` / `line-strong` are
  decorative grouping hairlines and are allowed to be quiet, so `line-control`
  was added at 3:1 for borders that *identify* a control (WCAG 1.4.11); card
  edges kept the light one.
- The destructive button's red could not carry white text at 4.5:1, so `danger`
  is its own token pair rather than the `critical` status tint.

`ink-ghost` is the one sub-AA token and is reserved for disabled controls and
"not set" fallbacks. It is never used for text carrying meaning.

### Copy and token audit

```bash
node scripts/copy-audit.mjs
```

Fails on an em-dash or en-dash in user-visible text, a raw Tailwind palette
colour, or an arbitrary font size. It strips comments properly first, so the
reasoning this codebase is written around can use whatever punctuation it likes.

### The component kit

`src/components/ui.tsx` is the only place a surface is defined. If a page needs
a colour the tokens do not cover, the token set is what is missing.

`Page` `Stack` `Panel` `Card` `Field` `Input` `Select` `Textarea` `Checkbox`
`Button` `Badge` `StatusBadge` `Notice` `Note` `ReadOnlyBanner`
`Empty` `SkeletonList` `Modal` `Table` `Tabs` `Attr` `AttrGrid` `DataField`
`Stat` `Meter` `PageHeader` `SubHeading` `ThemeToggle` `Logo` `AuthLayout`

`StatusBadge` maps every status string this app renders to one tone, so "paid"
is the same green on the invoice table and the payments ledger. Products, Ads
and Videos each used to ship a private `Attr` and the three had already
diverged.

### Navigation

Six collapsible groups (Support, Moderation, People, Commerce, Insight, Settings)
rather than a twenty-item scroll. Support (2026-09-30) comes first because a person is
waiting on each item in it; its Inbox shows the number of requests waiting on staff.
**Every earlier route and label is unchanged** - only the grouping is new. The group holding the current route is always
expanded; the rest remember their state in `localStorage`. A group whose items
are all hidden by role renders nothing, heading included.

---

## Verifying the gates

Two scripts drive the **real database with real logins** (anon key + password, so
PostgREST runs as `authenticated`, exactly what the triggers check).

```bash
# 0. Credentials come from .env (names in .env.example): FIXTURE_PASSWORD for
#    the rlstest-*/chatfx-* logins, DEMO_*_PASSWORD for the demo accounts.
#    No password is in any file here (2026-09-11).
# 1. Seed throwaway accounts + isolated fixtures (SQL editor / service role).
#    Put this line first, in the same run, with FIXTURE_PASSWORD from .env —
#    the seed refuses to create anything without it:
#      select set_config('cosora.fixture_password', '<FIXTURE_PASSWORD>', false);
#    Paste the printed ids into the F = {...} block of both scripts.
scripts/seed-test-admins.sql

# 2. Every role attempts every write; only its own may land.
node scripts/rls-matrix.mjs        # 60 cases

# 3. The ALLOW side — super_admin can do everything, incl. role grants.
node scripts/rls-superadmin.mjs    # 10 cases

# 3b. Chat moderation, WHO: reads, writes and both RPCs across all six roles.
#     Headline case — support is refused WRITING chat_block_reasons while being
#     allowed everywhere else (it may READ that table; roles.ts used to say
#     otherwise). Non-destructive (throwaway rows, nonexistent ids).
node scripts/chat-moderation-matrix.mjs

# 3c. Chat moderation, WHAT: does the pipeline do what it claims. 16 cases.
#     Blocklist rejects with no row and nothing queued; a flag pattern keeps the
#     message, locks the thread and queues exactly one review; a participant
#     cannot unlock; nobody — owner or admin — can UPDATE account_status
#     directly; an invalid regex is refused, and a  regex is shown to compile
#     while never matching; submit_report stores reported_reason verbatim and
#     leaves reason_id null; kept_locked ignores p_resume, resumed honours it.
#     Needs no seeded admins — it uses the three demo accounts.
node scripts/chat-moderation-behaviour.mjs

# 3d. The regression guard for the vendor_profiles.account_status removal.
#     Read-only, no login needed. Run this first if Vendors, VendorDetail,
#     Products or Ads fail to load.
node scripts/vendor-columns-check.mjs

# 4. Browser smoke: nav + read-only banner + disabled actions per role.
npm run build && npx vite preview --port 4174
node scripts/smoke.mjs

# 4b. The design system. Needs the preview server from step 4 up.
#     Walks every token in BOTH modes (a token the dark block forgot does not
#     throw, it silently inherits the light value) and computes the real WCAG
#     ratio for every fg/bg pair the app uses. 91 checks.
node scripts/theme-contrast-check.mjs

# 4c. Source-level copy audit. No server needed. Fails on an em-dash in
#     user-visible text, a raw Tailwind palette colour, or an arbitrary font
#     size. Strips comments first, so the reasoning in this codebase is exempt.
node scripts/copy-audit.mjs

# 5. ALWAYS clean up — these are admin logins with a known password.
scripts/drop-test-admins.sql
```

Both suites passed at time of writing; the fixtures and accounts were removed
afterwards, so the scripts need step 1 again before they'll run.

---

## Migrations added by this repo

Applied to the shared project (`supabase/migrations/`):

| Migration | What |
|---|---|
| `20260717140000_admin_panel_schema` | `products.rejection_reason`; `advertisements.moderation_reason/_at/_by`; refund columns on `subscription_invoices`; the `admin_flags` table + RLS |
| `20260717140100_role_gate_moderation_reasons` | Extends the Prompt-1 triggers so the *reason* columns are role-gated too (a vendor could otherwise stamp a fake `rejection_reason` on their own product) |
| `20260717140200_ads_rejected_status` | Adds `'rejected'` to `advertisements_status_check` (it allowed only draft/active/paused/ended) |
| `20260717150000_admin_role_values_rpc` | `admin_role_values()` — the real enum labels, so `admin-invite` validates a role against the live enum instead of a hardcoded copy that could drift |
| `20260717160000_user_has_password_rpc` | `user_has_password(email)` — service-role-only `SECURITY DEFINER` check of `auth.users.encrypted_password`, so `admin-invite` can branch on whether an existing (OTP-only) account actually has a password |
| `20260802120000_resolve_conversation_review_rpc` | `resolve_conversation_review(p_review_id, p_resolution, p_reason_id)` — see below |

`vendor_profiles.account_status` was added by Prompt 1 and **dropped again** by
textile-spark-net's `20260801095820`. Nothing in this panel may reference it.

### Why `resolve_conversation_review()` had to exist

Everything else Phase 3 needs was already in the database (Phases 1/2 in
`textile-spark-net`: `conversations.status`, `conversation_reviews`,
`keyword_blocklist`, `flag_patterns`, `chat_block_reasons`,
`account_suspensions`, `profiles.account_status`, `set_account_status()`).
Closing a review was the one gap.

`conversations.status` has **no admin-write RLS policy**. Phase 1 added a BEFORE
trigger that *allows* an admin to change it, but a trigger cannot grant
visibility — RLS decides which rows an UPDATE can match at all, and no policy
lets an admin match a conversation they are not a participant of. A client-side
`update conversations set status='active'` therefore matches **zero rows and
returns success**, and the UI would report a resumed chat that is still locked.
(The same silent-denial trap `assertWrote()` exists for.)

Resolving a review is also two writes that must not half-apply — the review row,
and for `resumed` the conversation row. So: one `SECURITY DEFINER` function,
authorization checked inside it against the same `support`/`super_admin`
predicate `set_account_status()` uses, and **every** failure path raises. Callers
can rely on `if (error) throw` alone for this one, unlike table UPDATEs.

---

## Money: units are not uniform

Verified against the edge functions that write these rows. Getting this wrong is
silent and expensive:

- `subscription_invoices.amount` — **rupees, excluding GST** (`gst_amount` is separate).
  The gateway captured `(amount + gst_amount) * 100` paise, so a refund of
  `amount * 100` would short the vendor the GST.
- `ad_orders.amount` — **paise** (`razorpay-create-order` does `rupees * 100`).
  Summing it beside invoice amounts without dividing by 100 overstates ad revenue 100×.
- **Discounts** (2026-09-29) follow each table's own unit:
  `subscription_invoices.discount_amount` is rupees (the list price is `amount + discount_amount`),
  `subscription_payment_orders.list_rupees` / `discount_rupees` are rupees beside a paise `amount`, and
  `ad_orders.discount_paise` is paise. The ledger converts them all to paise, like every other amount.

---

## Status per part

| Part | Status |
|---|---|
| 1 — Bootstrap, auth, role-gated shell | **Working**, verified in-browser across 3 roles |
| 2 — Admin & role management | **Working**; grant/change/demote verified allowed for `super_admin`, refused (trigger `42501`) for all others |
| 2b — Invite admin by email | **Working, all three branches verified (14/14): new-user invite, existing-OTP-only (grant + recovery email — the branch that matters, real `mail.send` confirmed), and existing-with-password (silent promote). `/reset-password` link-landing proven end-to-end. Email throttled by Supabase's built-in mailer (custom SMTP needed for volume); the amber warning surfaces a failed send honestly. Redirect-URL allow-listing is a dashboard step you must do.** |
| 3 — Product moderation queue | **Working**; approve/reject + required reason, live/rejected tabs |
| 3b — Video Closeups moderation queue | **Working**, and it was the blocking gap: one real vendor video had sat `under_review` since 2026-08-04 because nothing in this panel could act on `product_videos`. `/videos`, same three tabs, in-panel playback (a moderator has to watch the clip), per-item approve/reject with a required reason, and a vendor-wide "Approve all pending" wired to `approve_vendor_content_bulk`. Verified in a real browser against the live project: approved the real pending video and confirmed it plays in the signed-out buyer feed (`readyState 4`, HTTP 206). Reject, the required-reason gate and the no-`video_url` case were exercised on a throwaway row that was then deleted. **2026-09-05 follow-up:** that approved video turned out not to match its own listing (footage unrelated to its tagged product/category) and was rejected with a reason via `reject_vendor_content`. Separately, approving never cleared a stale `rejection_reason` left by a prior rejection — `Products.tsx` and `Videos.tsx` both rendered the red rejection banner off `rejection_reason` alone, so a re-approved row could show as rejected while its badge said live. Both now also require `status === "rejected"` before rendering the banner (verified against a live row carrying a stale reason: banner correctly does not show). The source-of-truth fix — `approve_vendor_content`/`approve_vendor_content_bulk` clearing `rejection_reason` on approve — is applied: textile-spark-net's `20260905170000_approve_vendor_content_clears_rejection_reason.sql`, live as ledger version `20260905172020` (confirmed by reading `pg_get_functiondef` off the database: both `approve_vendor_content` and `approve_vendor_content_bulk` now set `rejection_reason = null`). An earlier revision of this line said "not yet applied" because Supabase MCP was down that session. Also fixed while in this area: the dev server 404'd on `/favicon.ico` — there was no `public/` dir and no icon declared at all — closed with an inlined `data:image/svg+xml;base64,...` favicon in `index.html` matching the real `<Logo>` monogram, no new file needed. |
| 4 — Vendor accounts & verification | **Working.** Verification writes `vendor_profiles.is_verified`. Suspension is account-level (`profiles.account_status` via `set_account_status()`) and is **really enforced for chat and calling** — not yet for RFQs, quotes, listings or ads. See below. |
| 5 — Ads post-publish takedown | **Working**; needs a small cosmetic follow-up in textile-spark-net (below) |
| 6 — Subscriptions & billing | **Plan change / cancel working. Refunds cannot execute on this project — Razorpay keys are not set.** |
| 7 — Reporting + flagged-items log | **Working**, from real rows |
| Phase 3 — Chat moderation (7 screens) | **Working.** Review queue with pending + four audit tabs, thread transcript with the flagged-items log, keyword blocklist, flag patterns (with a live Postgres-side pattern test), block reasons, and Accounts. `resolve_conversation_review()` is applied and verified end to end against the live project (16/16). Support/super_admin only; verified with real logins by `scripts/chat-moderation-matrix.mjs`. |
| Phase 4 — Design system + eight new sections | **UI complete.** Every existing screen redesigned onto one token set with a real dark mode, and **zero behaviour change**, verified by extracting all 340 data-layer statements across the 26 touched files before and after and comparing them (identical, bar one em-dash inside an error string). `scripts/theme-contrast-check.mjs` passes 91 checks in both modes after fixing four real WCAG failures it found; `scripts/copy-audit.mjs` passes. **Real data, working now:** Ads → Monitoring and Geography. **UI only, on a development fixture until Phase 2 creates their tables:** Site content, Payments, Certificates, Discounts, Customers — all gated, routed and navigable now, and empty in a production build (verified by grepping the bundle). **Live Activity** is an external Clarity link and needs `VITE_CLARITY_PROJECT_ID` plus the snippet on the buyer site. **Certificates is built pending Andy's confirmation** that the certificate is physical. Not yet exercised with a real login: no admin credentials were available this session, so the role gates on the new sections are asserted from `roles.ts` rather than driven in a browser — run `scripts/smoke.mjs` after seeding throwaway admins to close that. |
| My Profile Phase 9 — FAQs | **Working.** `/faqs` add / edit / reorder / deactivate / delete on all three surfaces, verified end to end by textile-spark-net's `tests/faqs-admin-editable.spec.ts` as demo-admin (the buyer and vendor pages follow, no deploy). Non-admin and anon RPC calls are refused with 42501. Andy's content is loaded, and Seller Registration shows on the buyer app's `/seller` (2026-09-23). The arrows step past hidden rows. The support read-only view is not yet exercised with a real support login. |
| My Profile Phase 11 — MPF-3 | **Working, and live** since 2026-09-24 (`main` `106f84c`, bundle `index-BzKTnSmz.js`). Accounts, Chats, participants and actors read emails through the admin RPCs. textile-spark-net has revoked the interim signed-in grant (MPF-19), and its `profile-contact-privacy.spec.ts` passed against the live panel afterwards |
| My Profile Phase 15 — MPF-5 | **Working in this code** (2026-09-24). `account_status` is shown by one `AccountStatusBadge` on Accounts, Vendors and the Account status card. `deleted` is a grey badge, with no Suspend or Reinstate, because `set_account_status()` refuses a deleted account. Verified by textile-spark-net's `tests/admin-deleted-status.spec.ts` with the status rewritten in the browser: no deleted account exists, and deletion can't be undone. **Needs a deploy to reach `cosora-admin.vercel.app`** |
| My Profile Phase 22 — support writes FAQs | **Working in this code and in the database** (2026-09-24). The RPC gates are live (migration `20260924170736`). The live panel still shows support the read-only view until this repo is deployed. Verified by textile-spark-net's `tests/faqs-support-write.spec.ts` (2/2) on :5174: support adds, edits, reorders, deactivates and deletes on all three tabs; product_moderator has no FAQs entry and gets 42501 from every RPC |
| My Profile Phase 23 — FAQ read path on the CDN | **Working** (2026-09-24). No change to how this page writes. Every FAQ write now also rebuilds the site's CDN snapshots (a database trigger in textile-spark-net), and the page says changes reach the live page "within about a minute". Verified by textile-spark-net's `tests/faqs-snapshot.spec.ts` and `faqs-admin-editable.spec.ts` against this panel |

## Registering staff (`admin-staff`, 2026-10-01)

Admins → **Register a staff member**, for `super_admin` and `manager` (team roles only for a manager). It is for
people joining the Cosora team who don't have an address to sign in with yet:

- the `admin-staff` edge function (`verify_jwt: true`) generates the **employee ID** (`EMP-0001`), the **work email**
  (`first.last@cosora.in`, the sign-in name) and a **temporary password**;
- the password goes to the person's **personal email** by Resend (`RESEND_API_KEY`, `RESEND_FROM`). While Resend
  isn't set up, the panel shows it **once** to the registrar, and nothing stores it;
- at first sign-in `RequireAdmin` shows `ChangeTemporaryPassword` until they choose their own
  (`app_metadata.must_change_password`).

The **Staff directory** (`admin_staff_list()`) shows everyone registered, with **New temporary password** for when
someone is locked out. Their work email has no mailbox yet, so "Forgot password" can't reach them. The formats are
interim; the task to settle them is in textile-spark-net `documentation/ToDo.md`. Inviting by email (below) stays
for people who already have an address.

## Inviting admins by email (`admin-invite`)

The Admins screen can bring in someone who has **never used Cosora**. Deployed as
the `admin-invite` edge function (`verify_jwt: true`), for `super_admin` and, since
2026-09-26, `manager` (the five team roles only, checked before anything is created),
verified server-side exactly like `admin-refund-payment` — a `support` session
calling it directly gets a real `403 forbidden`, not a hidden button.

**No password is ever generated or emailed.** New people get a Supabase-generated
secure invite link and set their own password at `/reset-password`. The credential
is created by its owner and never travels through an inbox.

The link-landing page (`src/pages/ResetPassword.tsx`, routed at `/reset-password`
and the alias `/set-password`) is what makes invites usable at all. It sits
outside `RequireAdmin` — a brand-new admin who has never signed in must be able to
reach it. It establishes the session from the URL hash the link carries (explicit
`onAuthStateChange` for `PASSWORD_RECOVERY` / `SIGNED_IN`, plus a direct
`getSession()` fallback for the timing race), shows a set-password form, and on
success drops them into the panel. With no link session it shows a plain
"this link isn't valid" state, never a dead form.

### It branches on PASSWORD presence, not user existence

The panel logs in with email + **password**, but every existing Cosora account
today is **OTP-only** — `auth.users.encrypted_password IS NULL` (verified: the
real signed-up accounts all have no password). So "already has an account" does
NOT mean "can log into this panel". Branching on existence would strand every
existing user: promoted to admin, but with no password and no link, unable to
sign in.

So the function branches on password presence, decided by the
`user_has_password(email)` `SECURITY DEFINER` function (auth.users isn't
client-readable; service-role only). Three branches, each reported distinctly so
the UI's message always matches what actually happened:

| Situation | `outcome` | Email | UI |
|---|---|---|---|
| No auth user at all | `invited` (`created: true`) | invite link sent (`/auth/v1/invite` creates + sends) | green |
| Exists, **no password** (OTP-only — the common case) | `invited` (`created: false`) | set-password/recovery link sent (`/auth/v1/recover`) | green |
| Exists, **has a password** | `promoted` | none — they can already sign in | blue |
| Any "invited" where the email **failed** (e.g. rate limit) | `invited`, `emailSent: false` + `warning` | the admin is granted, but they can't log in until a link reaches them | **amber warning** |

The role is validated against the live enum via `admin_role_values()` **before**
any user is created; validating after would orphan an auth user on a bad role.
For the OTP-only branch the admin grant is applied first (durable, reversible)
and the email attempted second, so a transient rate limit can't block the
promotion — but the UI shows the amber warning, never a false "emailed".

### Email sending: verified, but rate-limited

Confirmed working end-to-end, not assumed — the auth log shows real sends of
**both** email types this feature uses:

```
{"event":"mail.send","mail_type":"invite",  "mail_to":"…+cosora-admin-invite@gmail.com","level":"info"}
{"event":"mail.send","mail_type":"recovery","mail_to":"…+cosora-otp@gmail.com",         "level":"info"}
```

(`invite` = new-user branch; `recovery` = existing-OTP-only branch.)

**But this project has no custom SMTP.** It uses Supabase's built-in mailer
(`noreply@mail.app.supabase.io`), which is strictly rate-limited and intended for
testing — a second invite minutes later failed with `email rate limit exceeded`.
It may also refuse addresses outside the project team.

That failure is handled correctly and was verified: the function returns the real
error, the UI shows it verbatim, and **no account is created** (confirmed: zero
orphaned users after a rate-limited attempt). Nothing is ever reported as invited
when the email didn't go out.

**To use invites for real, configure custom SMTP** in Supabase → Auth → SMTP
Settings. Until then, expect invites to fail whenever the built-in quota is spent.

### Invite links must be allow-listed (DASHBOARD STEP — you must do this)

The invite calls `admin-invite` with an explicit
`redirectTo = <panel origin>/reset-password` — never the global default. But
Supabase **silently drops any `redirect_to` that isn't allow-listed** and falls
back to the project's Site URL, so the invitee lands on the **main app** instead
of this panel. This is not fixable in code.

In Supabase → Auth → **URL Configuration → Redirect URLs**, add:

- `http://localhost:5174/reset-password` — for local use
- the deployed origin's `/reset-password` once this panel is hosted

**Leave the Site URL pointed at the main app** — its own auth flows depend on it.
This is an *additional* allowed redirect, not a replacement. (`http://localhost:5174/**`
also works if you prefer a wildcard. `ADMIN_INVITE_REDIRECT_URL` overrides the
client value if set as a function secret.)

### Verifying the invite flow

```bash
scripts/seed-test-admins.sql          # throwaway logins
node scripts/invite-branches-test.mjs # ALL THREE branches + authz + validation (14 checks); recovery email SENDS
node scripts/invite-ui-branches.mjs   # browser: the 3 confirmations incl. the amber email-failed warning
node scripts/reset-flow-test.mjs      # /reset-password consumes a link session & sets a working password (6 checks)
node scripts/invite-tests.mjs         # (earlier) authz + enum validation + promote branch
node scripts/invite-send-test.mjs     # the invite branch — SENDS A REAL EMAIL
scripts/invite-tests-cleanup.sql      # ALWAYS run: reverts promotions, deletes test users
```

`invite-branches-test.mjs` targets two fixtures by fixed email — an OTP-only
(no-password) non-admin and a with-password non-admin — which must be seeded first
(create an `auth.users` row with `encrypted_password` NULL vs. a bcrypt hash; the
emails are in the script header). `invite-tests-cleanup.sql` removes everything,
including any `+cosora-*` invitees the tests create.

`invite-send-test.mjs` defaults to a plus-addressed variant of the project
owner's own inbox, so a test invite can only ever reach the person running it.
The cleanup script also reverts `demo-buyer` / `demo-vendor`, which the tests
promote to exercise the existing-user branch.

---

### Known limitations — read before trusting the UI

**Suspension is real, but it is not total.** Setting `profiles.account_status =
'suspended'` (only ever through `set_account_status()`) is enforced server-side
for two things, and they are the two that matter most:

- **Messaging.** `messages_insert` requires the sender's `account_status` to be
  `'active'`, so a suspended account cannot send a message even with the UI
  bypassed entirely.
- **Calling.** `callGate()` in textile-spark-net refuses in both directions
  (caller suspended, target suspended) and the vendor's contact card — phone,
  email, address, website — is hidden by the same rule.

It does **not** yet stop a suspended account posting RFQs, submitting quotes,
uploading products or videos, running ads, or writing reviews: those insert
policies are not gated on account status. Widening that is a deliberate product
decision — suspending someone over one chat incident should arguably not also
kill a live, paid ad campaign — and is tracked as its own migration.

The old claim here, that suspension "writes the row and nothing more", was
written before the chat gate shipped and is no longer true. The vendor screen's
banner says the same thing this paragraph does.

**Refunds are real code that has never executed.** `admin-refund-payment` is
deployed (`verify_jwt: true`) and calls Razorpay's live refund API. It has
**no simulation mode** — if the keys are missing or the call fails, it writes
nothing. Two things currently block an end-to-end refund:

- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` are **not set** on this Supabase
  project. The function returns `503 not_configured` (confirmed by a real
  `finance_admin` call, which passed authorization and stopped there).
- All 7 existing invoices have `razorpay_payment_id = null` — they were seeded,
  not paid through the gateway. There is no payment to reverse, and the function
  refuses them with `no_payment_id`.

So the refund path is authorization-verified and gateway-correct, but the actual
Razorpay call is **unproven** until keys are set and a real payment flows through.
Nothing is ever marked refunded without a refund id from Razorpay.

**Pending refunds finish through the webhook** (subscriptions P1, 2026-10-08; built, not live). A Razorpay
`pending` refund is recorded as `refund_status = 'pending'` and the invoice stays `paid`; Razorpay's
`refund.processed` or `refund.failed` event reaches the buyer repo's `subscription-webhook`, which completes or
fails it (a full refund sets `status = 'refunded'`, and a processed one issues a credit note). The Razorpay dashboard
must send those events to that webhook. Until P1 is live, a pending refund is reconciled by hand.

**Ads: pause is reversible by the vendor, reject is not.** `guard_ad_activation`
only permits reactivation from `paused`, so a vendor can resume a *paused*
campaign themselves; a *rejected* one they cannot. Use reject for anything that
must stay down. The UI states this.

**No pre-publish ad gate was added.** Ads still auto-publish on payment, as
before. This screen is takedown-only, by design.

**This is not a dispute system.** The flagged-items log is a note + timestamp +
author attached to a vendor/product/ad, for internal tracking. There is no
order/transaction/complaint concept in Cosora for a dispute to attach to, so no
status, assignee, or resolution exists. Labelled as such in the UI.

**Chat moderation — read these before trusting the screens:**

- **`20260802120000` must be applied before the review queue works.** Resume and
  Keep locked call `resolve_conversation_review()`; until the migration is run
  every action on that page fails with `PGRST202 function not found`. Nothing
  half-applies — it just doesn't work.
- **Blocking is two calls, not one transaction.** "Block buyer/vendor" calls
  `set_account_status()` and *then* `resolve_conversation_review()`. Suspend-first
  is deliberate: the reverse order fails silently in the way that matters — a
  review marked `buyer_blocked` with nobody actually suspended looks handled and
  leaves the queue. If the second call fails the UI says exactly that, and the
  item stays visibly pending.
- **There is no buyer profile page in this panel**, because buyers exist here
  only as chat participants. The buyer's suspend/reinstate control therefore
  lives on the chat thread view, next to the vendor's; the vendor gets the same
  control on their own vendor page as well.
- **Which participant is the buyer is inferred**, from whether they hold a
  `vendor_profiles` row — nothing on `conversations` records it. When neither or
  both do, the queue **disables** Block buyer / Block vendor and says why rather
  than guessing. Blocking the wrong person is not recoverable.
- **No realtime.** `conversations` is in the realtime publication, but this repo
  has no subscriptions anywhere and building that for one list would be a new
  pattern for its own sake. The chat lists refetch on window focus instead (a
  per-query override — the global default is `refetchOnWindowFocus: false`).
- **The chats list is capped at 200** most-recently-active conversations and the
  thread view at 500 messages. Both say so on screen when the cap is hit; older
  rows are not below, they are not loaded.
- **Deleting a flag pattern is not deactivating it.** Existing
  `conversation_reviews` rows point at it and a deleted one leaves them with no
  label — the queue then shows "pattern since deleted". The UI says this.

### Follow-ups required in `textile-spark-net`

1. **Broader suspension enforcement** (functional): `profiles.account_status`
   (never `vendor_profiles.account_status` — that column no longer exists) is
   already enforced for messaging and calling. Extending it to RFQ, quote,
   product, video, ad and review inserts means ANDing an `account_is_active()`
   predicate onto those `with_check` clauses. Own migration, independently
   revertable.
2. **Ad `rejected` status** (cosmetic): `src/lib/queries/ads.ts` types
   `AdStatus = "draft"|"active"|"paused"|"ended"` and `Advertisements.tsx` maps
   status → badge colour. A `rejected` ad renders with an unstyled badge until
   `'rejected'` is added to that union and map. Behaviour is already correct —
   the vendor's resume button only renders for `active|paused`.
3. **`trustSealFromParts` is duplicated** in `src/lib/trustSeal.ts` here (the two
   repos share no package). If the buyer-side seal rule changes, change both or
   this panel will explain a seal buyers aren't seeing.
