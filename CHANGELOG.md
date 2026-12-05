# Changelog

Reverse-chronological. Newest entry at the top.

Companion to `README.md`, which describes the panel as it stands *now*; this file records
how it got there and why. The buyer/vendor app keeps its own, much longer log at
`textile-spark-net/documentation/changelog.md` — a change touching both repos gets an
entry in each, from that repo's point of view.

---

- 2026-12-05 (branch `fix/subs-review-leftovers-2026-12-05`; database in textile-spark-net migration `20261205170000`;
  **LIVE 2026-12-05 (main `7df6ede`)**)
  **Types follow the subscription clean-up** (vendor subscriptions review VS-D2): `database.types.ts` no longer lists
  `vendor_subscriptions.account_manager_id` / `real_time_alerts_enabled`, `lead_cap_used()` or `next_invoice_number()`,
  which the database dropped. Nothing in the panel read them.

- 2026-12-05 (branch `fix/subs-review-2026-12-05`; database in textile-spark-net migration `20261205150000`;
  **LIVE 2026-12-05 (main `906c5d7`)**)
  **My vendors shows what sellers are waiting for** (vendor subscriptions review VS-H4): the sidebar counts sellers'
  unread messages and open call requests for the sellers the admin serves (`admin_am_inbox_status()`, every minute).
  Before, a seller's message to the account team reached nobody.

- 2026-12-05 (branch `fix/admin-review2-low-2026-12-05`; database in textile-spark-net migration `20261205140000`;
  **LIVE 2026-12-05 (main `ffab9e9`)**)
  **Admin review 2026-12-04, second pass: the Low items (AR2-L1, L4, L6, L7 here; L2, L3, L5 in the database).**
  - `useUnsavedChanges`: a confirmed link out of an edited page takes the guard history entry off first, so Back lands
    on that page once (it showed it twice); `leavingRef` stops the Back handler asking again while the router
    re-renders.
  - Ad review: the oldest wait reads in days past 48 hours.
  - Products: Approve asks first ("Approve anyway") when a listing has no photo, no price or no category.
  - `src/lib/database.types.ts` regenerated from production (public schema); 41 `as never` casts removed (25 function
    names, 16 argument objects); `saveAttribute`, the category picture setter and `saveReason` cast one nullable
    argument each, with a note.
  - The database side: browsers can no longer call seven superseded admin functions; CSP reports are pruned after 90
    days; a seal campaign approved before its start gets the badge when it starts.

- 2026-12-05 (branch `fix/admin-review2-medium-2026-12-05`; database in textile-spark-net migrations `20261205120000`,
  `20261205130000`; **LIVE 2026-12-05 (main `9bace75`)**)
  **Admin review 2026-12-04, second pass: the Medium items (AR2-M1–M4).**
  - A page that crashes or whose file won't load stays inside the shell with a message (`RouteErrorBoundary`, per
    section and around the app); it used to empty the whole panel.
  - Chat review offers "Block <name>" for each person when both or neither have a seller profile, and the reason dialog
    asks which role they played (`ReasonPicker` `askSide`); blocking was unavailable there.
  - Ads › Monitoring reads `admin_ads_monitoring()` (lists capped at 100 with full counts) instead of downloading every
    campaign and paid order; the browser-side totalling helpers in `lib/adsAnalytics.ts` are gone.
  - `admin_rfq_review_status()` feeds the sidebar count and an alert on every other page while a requirement has
    waited more than 4 hours; the queue's overdue mark moved from 5 minutes to 4 hours (buyers are now told "a few
    hours on working days").

- 2026-11-23 (branch `fix/admin-review-low3-2026-11-23`, on top of Low batch 2; database in textile-spark-net migration
  `20261123110000`; **LIVE 2026-11-23 (main `fd35854`)**)
  **Admin review: Low batch 3 (AR-L41–L48, L50–L52).** One in-app confirmation (`useConfirm()`) replaces every browser
  `confirm()`; the vendor page shows bulk imports and contact reveals; `/leads?lead=` opens a request (Support's links
  now land on it) with Copy link; tables say when they scroll and short ones fit a phone; Products tab counts; 44 px back
  links; "More below" in the rail; review notes say why a message is missing; long searches are cut. L49 kept (Mitra).

- 2026-11-23 (branch `fix/admin-review-low2-2026-11-23`, on top of Low batch 1; database in textile-spark-net migration
  `20261123100000`; **LIVE 2026-11-23 (main `fd35854`)**)
  **Admin review: Low batch 2 (AR-L21–L40).** Confirmations for picture replace / default, blog category delete and role
  changes; Reports keep paise; carousel times in India time; failed reads are errors (System Health, Reports, Admins);
  sign-out is this browser only; managers aren't offered refused resets; the role notice names sections; unknown requests
  and malformed vendor ids are "not found"; broken pictures show a tile; phone tap targets and 15-row queues; two page
  widths and a larger Geography map; tab roles; overdue cues; System Health shows embedding usage and CSP reports.

- 2026-11-23 (branch `fix/admin-review-low1-2026-11-22`; database in textile-spark-net migration `20261122140000`;
  **LIVE 2026-11-23 (main `fd35854`)**)
  **Admin review: Low batch 1 (AR-L01–L20).** Approvals no longer refetch every loaded queue page; Paused is look-only;
  overseas registrations wait for document review and vendor_ops reviews documents (Mitra); one-call reason moves;
  View on site links (`lib/site.ts`); form question errors in words; a request's subject opens; India-time support and
  blog times (`lib/ist.ts`); fraud record links; billing incidents page; Finished includes budget-used and archived
  campaigns; plan names and a visible plan-price load error; refund and scheduled-publish wording; blog button links
  checked; unused blog pictures removed; banner destinations checked against the app's routes (`lib/cosoraRoutes.ts`).

- 2026-11-22 (branch `fix/admin-review-medium3-2026-11-22`; database in textile-spark-net migration `20261122130000`;
  **LIVE 2026-11-22** with Medium batches 1 and 2)
  **Admin review 2026-11-22: Medium batch 3 (AR-M42–M46).**
  - `vercel.json`: Content-Security-Policy, X-Robots-Tag, HSTS, COOP; `public/robots.txt`; robots meta (M45).
  - Videos: Approve disabled with the reason for a video with no file or over 60 s (M42). Subscriptions and Invoices
    page by (created_at, id) (M43). Feature switches save over the loaded version, refresh on a clash (M46).

- 2026-11-22 (branch `fix/admin-review-medium2-2026-11-22`, on top of Medium batch 1; database in textile-spark-net
  migration `20261122120000`; plan `textile-spark-net/documentation/admin-review-medium2-plan-2026-11-22.md`; **LIVE
  2026-11-22**)
  **Admin review 2026-11-22: Medium batch 2 (AR-M22–M41).**
  - Lists: Ads and its review queue 50 at a time, Ads Monitoring every row with India-time days and live money,
    Certificates one tab at a time with counts, Requirement review in pages of 100 with a confirmed Approve
    (`components/LoadMore.tsx`).
  - Customers reads when its summary was built (a 10-minute job rebuilds it, Mitra) and warns when that failed.
  - Safety: `hooks/useUnsavedChanges.ts` on Theme, the carousel and Billing details; identity re-read every minute, on
    focus and after a refusal; invite, recovery and new-password sign-ins logged; buyer pictures only from Cosora's
    Storage (`lib/storageUrl.ts`); `components/RoleLink.tsx` hides links a role can't open; `lib/moneyRefresh.ts`.
  - Accounts debounced and in the address, refreshed after a status change; Support settings panels keep each other's
    edits; plan dialogs say listings over the limit are paused; incident help text corrected.
  - Look: `Tabs` show More tabs on phones; `Explainer` folds page explanations on phones, in plain words; photo links
    named.

- 2026-11-22 (branch `fix/admin-review-medium1-2026-11-22`; database in textile-spark-net migration `20261122110000`;
  plan `textile-spark-net/documentation/admin-review-medium1-plan-2026-11-22.md`; **LIVE
  2026-11-22**)
  **Admin review 2026-11-22: Medium batch 1 (AR-M01–M05, M07–M21).**
  - Address state: `hooks/useUrlState.ts` (`useUrlState`, `useUrlFilters`) keeps tabs, filters and searches in the
    address on 25 pages (Products, Videos, Catalogues, Ads and its queues, Admin Log, Payments, Customers, Leads, Support
    queues, Subscriptions, Chats, Chat review, Registrations, Premises photos, Reported reviews, Reports, Blogs, Content,
    Certificates, Attributes, My vendors, Requirement review). Back: `components/BackLink.tsx` on vendor, chat and ticket
    pages. Sign-in returns to the page asked for (`safeReturnPath`); sign-out and an account switch clear the query cache.
  - Moderation queues: `lib/queuePaging.ts` + `components/QueueSortToggle.tsx`: 50 at a time, oldest first on In review
    (Mitra, "Toggle on the page"). Premises photos' Approved list pages to the end; photo and KYC decisions send what the
    moderator saw and refresh the queue and badge; Reported reviews and the Review queue load in pages and decide only
    what's on screen.
  - Pages: the suspension card says what suspension stops; Geography counts every vendor; System Health describes and
    watches all 26 jobs (`expectedGapMinutes`); trending hides say they're instant; billing incidents label failed
    refunds and both autopay kinds; the chat thread no longer reloads on every focus or re-signs every file.
  - Look: no `text-ink-ghost` on meaningful text; dark `ink-muted` and `ink-faint` raised to AA; KPI figures wrap on
    phones instead of "₹25,57,5…".

- 2026-11-22 (branch `fix/admin-review-high-2026-11-22`; database in textile-spark-net migrations `20261122100000`,
  `100100`, `100200`; plan `textile-spark-net/documentation/admin-review-high-fixes-plan-2026-11-22.md`; **RELEASED
  2026-11-22**, main c974fdb)
  **Admin review 2026-11-22: the 18 High items (AR-H01–AR-H18).**
  - Subscriptions: cancel, plan change and the 7-day close turn the seller's autopay off first when it runs
    (`withAutopayOff`, `subscription-autopay` admin_cancel); Refund is refused on an invoice credited into a later plan;
    refunded invoices list their credit notes with PDFs (`CreditNotes`); the search keeps the list on screen.
  - Payments and Reports: live money in the totals, test and demo money on their own line, a Money filter; paid ad orders
    are refunded through Razorpay or marked "no refund needed" (`admin-refund-payment` adOrderId).
  - Products, Videos, Catalogues: decisions carry the listing revision the moderator saw (`fetchListingRevs`,
    `admin_listing_decide`); Approve on a rejected item asks first.
  - Vendors: pages of 50 from `admin_vendor_list`, search and onboarding filter in the address.
  - Support: a colleague's request is taken over explicitly, a reply on it asks first; realtime refreshes coalesced.
  - Dialogs (`Modal`): typed work asks before Esc, backdrop or Back closes it; Back closes a dialog; named, take focus,
    lock the page's scroll. Blog publish time in IST both ways. Chats search debounced. Phone: ticket and carousel fit.
  - Edge functions: `admin-refund-payment`, `admin-staff`, `admin-invite` confirm the caller with Supabase Auth and refuse
    an account on a temporary password; the refund function refuses a credited invoice and refunds ad orders.

- 2026-11-18 (branch `product-moderation/release`, merge `468c8e2` of `product-moderation/removal` into main `37ecb85`, with
  textile-spark-net's merge, which holds migration `20261118190000_product_moderation.sql`; **LIVE 2026-11-19**: migration
  applied, main `1f0d7f7`, bundle `index-DxG0TmSY.js`) **Products: Remove, Flag and Reinstate, with a reason picked in the dialog;
  Moderation reasons page.** Merged with what main added since 2026-10-07: the Paused tab, the "edited after review"
  badge and notice, Review details (its buttons now follow the card: Flag or Reject, Remove, Approve) and the
  stale-status check. Manager moderates products; super admins and managers edit the reasons and reinstate.

- 2026-11-14 (branch `fix/todo-open-items-2026-11-05`, with textile-spark-net branch of the same name, which holds migration `20261114110000_lead_deadline_everywhere.sql`) **Leads: "Deadline passed".** A requirement still open but past its 7-day deadline (`rfqs.expires_at`) is its own stage, `expired`, labelled "Deadline passed", with its own filter chip and a count in the window summary; it is no longer counted as overdue. A lead's detail says "Takes quotes until …" or "Deadline passed …". Mitra, 2026-11-05: "complete them fully" (ToDo "Apply the requirement deadline everywhere leads are counted or announced").

- 2026-11-14 (branch `buyer-signup/email-verified`, with textile-spark-net branch `buyer-signup/fixes`, which holds migration `20261114100300_staff_email_verified.sql`; not released) **Unverified emails are labelled.** A buyer can type any email on sign-up's Account Information, and staff saw it beside the account as if it were theirs. Accounts and a support request's Requester now say "not verified" beside an email that isn't the account's confirmed sign-in address (`admin_email_verified(ids)`, the roles of `admin_profile_emails`; `admin_support_get().requester.email_verified`). The requester's "Open vendor page" now shows only for a real seller (`has_store` follows `admin.is_real_seller()`), not for a buyer who once ticked Seller on Register. Buyer sign-up audit 2026-11-13, item 14b.
- 2026-11-13 (branch `onboarding/open-items`, with textile-spark-net `onboarding/open-items`; no migration) **Tabs** no longer show a vertical scrollbar. `overflow-x-auto` makes CSS scroll the other axis too, and each tab hung a pixel over the bar's line, so every tab bar with counts (Registrations, Premises photos, …) showed scroll arrows on Windows. The bar hides its y axis and nothing overhangs; the active underline keeps its 2px. Checked by textile-spark-net `tests/local/admin-pages.spec.ts` (fails on the old component).
- 2026-11-13 (branch `onboarding/registration-fixes`, with textile-spark-net branch `onboarding/registration-fixes`, which holds migrations `20261113100000`–`100400` and `100900`; **RELEASED 2026-11-13**: main 6ec04a6, migrations applied) **Registrations** and **Premises photos**. Registrations (People; super admin, vendor ops, support): sellers outside India waiting for approval (approve, or ask for changes with a reason the seller sees; approving needs a signed Supplier Agreement) and sellers with documents nobody has reviewed, oldest first with days waiting, 50 at a time. Premises photos (Moderation; super admin and product moderator decide, support reads): the review queue and the approved list; approve, reject or pull down with a reason. Nav counts from `admin_registration_queue_counts()`, refreshed every minute. A seller's page gains a registration panel, and the KYC panel shows what came with each document (PAN holder and address, GSTIN, an overseas seller's registration number, tax ID and photo ID, with the country). Sections `registrations` and `premises-photos`.
- 2026-10-31 (branch `ranking/f3`, with textile-spark-net branch `ranking/f3`, which holds migration `20261031100000_ranking_f3_attribute_definitions.sql`) **Form questions** (Ranking F3). A new page under Content: the category questions of the buyer app's listing form (by category and subcategory, plus the per-seller-type ones) and requirement form (by question set and section). Super admins edit a question's label and its Hindi and Gujarati, options, placeholder, unit, required, and for requirement questions the listing question it matches and its weight; add questions (ordinary kinds only); turn questions off and on (the core requirement questions can't be turned off). A question's key and kind never change. Writes go through `admin_attribute_save` / `admin_attribute_set_active` (super admin only) and land in the Admin Log; managers read. Section `attributes`.
- 2026-10-20 (branch `fix/low-2026-10-20`, with textile-spark-net branch `fix/low-2026-10-20`, which holds migration `20261020140000_account_search_by_phone.sql`; **RELEASED 2026-10-21**: main e555ee8, migration applied)
  - Why: the 2026-10-20 admin audit's low list; Mitra: "go on with the low list".
  - Accounts: search by name, email or phone (the migration matches a number's digits; it never returns the number).
  - Certificates and Vendors read every row in pages (`lib/readAllPages.ts`): one read stopped at 1,000 rows with no error, which hid the newest certificate orders and the vendors late in the alphabet.
  - Site content: banner start and end days are IST days whatever the browser's zone is, and the list shows them in IST (an admin abroad scheduled banners hours off).
  - Chats: a search's matching ids go 100 at a time (`chunks` / `IN_CHUNK`), merged to the newest 200: up to 500 ids made a URL the gateway refused.
  - Chat thread: file links are re-signed 5 minutes before the hour they last, and on returning to the tab once stale.
  - Tests: textile-spark-net `tests/local/low-fixes.spec.ts` 6/6 (all six failed on production's code) and `tests/local/admin-pages.spec.ts` 10/10 (every page, every role).

- 2026-10-20 (branch `fix/medium-2026-10-20`, with textile-spark-net branch `fix/medium-2026-10-20`, which holds migration `20261020130000_admin_audit_medium_fixes.sql`; **RELEASED 2026-10-20**: main 750256e, admin-staff v6 and admin-refund-payment v10 deployed, migration applied)
  - Why: the 2026-10-20 admin audit; Mitra: "tackle leaked-password protection, the staff temporary-password gaps, and also the medium list".
  - admin-staff: temporary passwords expire after 72 hours (`temp_password_issued_at` in app_metadata, set on register and reset); `set_password` refuses a password in Have I Been Pwned's breached list (k-anonymity; allowed if the service is down); a manager can't reset a deactivated super admin's or manager's password. The database now refuses an account on its temporary password (the migration above).
  - ResetPassword (set-password and reset links): the same breached check (`lib/pwnedPassword.ts`) and the same rule as `set_password` (10 characters, letters and numbers). Supabase's own leaked-password protection needs a paid plan.
  - Session: only a different person shows "Checking admin access"; the same person's events (the hourly token refresh) re-read the identity quietly and keep the page, so an unsaved blog draft or open form survives. A failed quiet re-read keeps the identity shown.
  - Products, Video Closeups, Catalogues: approve and reject apply only if the listing still has the status the moderator was shown (`lib/moderation.ts`); otherwise "This changed since the list loaded" and the list refreshes.
  - Refunds (`lib/refunds.ts`, admin-refund-payment): state comes from `refund_status`, not the refund id a failed refund keeps, so a failed refund can be retried and can't close the 7-day guarantee; a pending one isn't sent twice; the claim drops a failed refund's id so Razorpay's event can finish a retry; an unrecorded final write answers `recorded: false` ("don't refund again"); older invoices' paise are rounded (amount and gst_amount are whole rupees, so this was never wrong in practice).
  - Ads: the Moderation view's pause dialog says only Cosora can resume (it said the vendor could). Scheduled campaigns already had a tab (Review › Scheduled); none added.
  - Tests: textile-spark-net `tests/local/medium-fixes.spec.ts` 12/12; SQL harness 27/27 (3/14 before).

- 2026-10-20 (branch `fix/serious-2026-10-20`, with textile-spark-net branch `fix/serious-2026-10-20`, which holds migration `20261020120000_serious_fixes.sql`; **RELEASED 2026-10-20**: main 48cccc6, migration applied to production)
  - Why: the 2026-10-20 admin audit; Mitra: "tackle all the serious issues".
  - Landing: each role is sent to a real route. The list named sections, and three sections' routes differ from their names (`rfq-review` → /requirement-review, `category-images` → /category-pictures, `hero-slides` → /new-arrivals-carousel), so super_admin, manager and product_moderator went to /rfq-review, the `*` route sent them back to "/", and the two redirected for ever after every sign-in. Account managers now land on My vendors instead of Reports.
  - Leads: a requirement's photo links are http(s) only (`useLeadDetail` filters with `safeHttpUrl`). `rfqs.images` is buyer-written text; a `javascript:` entry in the `<a href>` ran in the admin's session. The database refuses such addresses too (the migration above).
  - Database, same migration: requirements with 4-5 photos can be approved (rfqs allowed 3); `admin_profile_search` answers super_admin, support and manager, `admin_profile_emails` those and vendor_ops (any staff role could list account emails).
  - Tests: textile-spark-net `tests/local/serious-fixes.spec.ts` 7/7; SQL harness 25/25 (8/25 before).

- 2026-10-18 (branch `fix/chat-files-review-2026-10-18`, with textile-spark-net branch `fix/first-fixes-2026-10-18`, which holds migrations `20261018160000`–`20261018160200`; built and tested locally, **NOT released**). Chats: the whole conversation, files included.
  - Why: Mitra, 2026-10-18: "The admin panel should be able to read the entire chat and not just the screenshot." The buyer app now sends real photos, PDFs, voice notes and contact cards, and the thread showed only their labels ("📷 Photo"), and only the first 500 messages.
  - `src/pages/ChatThread.tsx`: messages are read in pages of 1,000 until the end; photos, PDFs and voice notes show inline through signed links to the private `chat-attachments` bucket (support and super admins may read it); a contact card has "Show number" (`admin_chat_contact_number`, an Admin Log `reveal_contact` row each time); a panel lists who blocked whom (and whether it was lifted) and each person's star / archive / delete-for-me (`admin_conversation_state`); a divider marks where a person deleted the chat for themselves (staff still see every message); a "blocked" badge in the header.
  - `src/lib/database.types.ts`: the five `messages.attachment_*` columns and the two RPCs, by hand until regenerated.
  - Tested: typecheck, build; the buyer repo's `tests/local/block-everywhere.spec.ts` opens a 1,009-message chat as support (all loaded, photo, PDF, number reveal with its Admin Log row, block and delete-for-me shown).

- 2026-10-18 (with textile-spark-net migration `20261018150000_search_trends_categories_only`; **RELEASED 2026-10-18**). Trending searches: categories only, for now (Mitra). The page shows the new `search_trending_terms` switch: while it is off, a notice says typed terms aren't shown on the site and why (a script can pose as 3 visitors), and the terms table is there to watch. `lib/searchTrends.ts` reads `terms_switch`.

- 2026-10-18 (branch `search/trending-searches`, with textile-spark-net's branch of the same name, which holds migrations `20261018120000_search_trends` and `20261018120100_search_trends_job`; **LIVE 2026-11-23 (main `fd35854`)**). Trending searches: a new page, Insight › Trending searches (`/trending-searches`, section `search-trends`).
  - Why: the buyer's /search now lists "Trending yesterday / this week / this month" and the most searched categories, measured nightly from Cosora's own searches; a typed term appears only once 3 different visitors searched it. People type anything, so staff need to see what is published and take a term down.
  - The page (`src/pages/TrendingSearches.tsx`, `src/lib/searchTrends.ts`): the list in force with visitors and visitor-days, the switch's state, hide (from the list or typed, with a reason, in the Admin Log), hidden terms with "Let back", recent computations. Super admins, support and managers read; super admins and support hide (`admin.require_search_trends`).
  - `roles.ts`, `Shell.tsx` (nav), `App.tsx` (route), `database.types.ts` (three RPCs, by hand until regenerated).
  - Tested: typecheck (an injected error is caught), build; the buyer repo's browser spec opens this page as a manager (counts, no Hide) and as support (hide with a reason; gone from the buyer's page).

- 2026-10-17 (branch `fix/batch-2026-10-17`, with textile-spark-net's branch of the same name, which holds migrations `20261017100000`–`20261017140000`; **RELEASED 2026-10-17**, admin main `d9aa30e..ae65db7`, after those migrations were applied): Mitra's ten bugs, the admin side.
  - **Requirement review** (`/requirement-review`, section `rfq-review`: super_admin, product_moderator, manager): buyers' open requirements wait here before sellers see them; Approve, or Not approve with a reason; the navigation shows how many wait. **Requirement reasons** (`/requirement-reasons`): managers and super admins write what the buyer reads. `lib/rfqReview.ts`.
  - **Products › Review details**: everything the vendor entered (all columns, every other answer, every picture, the listing's videos and PDFs), with Approve / Reject. Vendor-written links are shown only when http(s) (`safeHttpUrl`; a `javascript:` picture URL was found by the commit security review before release).
  - **Category pictures**: New Arrivals has no pictures of its own any more; a tile is its category's picture on every page.
  - **Videos**: the tagged listing shows its status, with a note when buyers can't open it.

- 2026-10-16 (branch `fix/report-verified-2026-10-16`, with textile-spark-net's branch of the same name, which holds migration `20261016120000_support_requester_unverified.sql`; **RELEASED 2026-10-16** after that migration was applied): **A request from an unverified number says so.** While the test sign-in code accepts any 6 digits, the account behind a fraud report may not own its number. `admin_support_get()` now returns `requester.phone_unverified` (the account was created by `otp-dev-verify`), and the request page's Requester panel shows "Phone number not verified" for it. Files: `src/lib/support.ts`, `src/pages/SupportTicket.tsx`. Tested in textile-spark-net's `tests/local/cat-pics-reports-jpeg.spec.ts` (2c). `tsc` 0.

- 2026-10-16 (branch `fix/jpeg-reports-2026-10-16`, with textile-spark-net's `fix/cat-pics-reports-2026-10-16`, which holds migration `20261016100000_reports_in_app_admin_jpeg.sql`; built and tested on the local stack; **RELEASED 2026-10-16** after that migration was applied to production): **Pictures are JPEG only; reports arrive.** Mitra: "all the input pictures from the admin should only accept Jpeg format for the performance optimisation and fast rendering speed"; "the report option should get all the reports in the admin panel and not via email".
  - `src/lib/jpeg.ts` (new): `JPEG_ACCEPT`, `JPEG_ONLY`, `isJpegType()`, `assertJpeg()` (type and the bytes FF D8 FF, so a PNG renamed .jpg is refused). Used by banners (`siteContent.ts`, `Content.tsx`), category pictures (`categoryImages.ts`, `CategoryImages.tsx`; re-encoded as JPEG, they became WebP), blog images (`blogs.ts`, `BlogImageField.tsx`, `Blogs.tsx`) and support replies (`support.ts`, `SupportTicket.tsx`; PDFs and voice notes unchanged). Uploads are named `.jpg`. The unused `IMAGE_TYPES` maps are gone. Hints and the New Arrivals tile hint (a plain white background; JPEG has no transparency) say so.
  - Server side (the buyer repo's migration): the `site-content` bucket takes `image/jpeg` only, its insert/update policies want .jpg/.jpeg, and `admin_support_prepare_upload()` refuses other picture types. The same migration lets every signed-in buyer and seller send fraud reports and feedback, so the Fraud reports and Feedback boards receive them (the support rollout had kept them out; nothing ever arrived).
  - Tested in textile-spark-net's `tests/local/cat-pics-reports-jpeg.spec.ts` (manager: PNG and renamed PNG refused, JPEG saved; Storage API refuses PNG banners and .webp names; Support sees a new report and feedback) and `scripts/reports-jpeg/harness.sql`. `tsc` 0, production build.

- 2026-10-14 (branch `feat/hero-slides-2026-10-14`, with textile-spark-net's `fix/buyer-minor-2026-10-14b`, which holds migration `20261014150000_hero_slides.sql` and the `site-config-snapshot` change; built and tested on the local stack; **RELEASED 2026-10-14** after textile-spark-net's migration was applied and its site-config-snapshot deployed): **New Arrivals carousel.** Mitra: "the top carousel in the new arrivals should be controllable as in what to put in the top carousel". `/new-arrivals-carousel` (section `hero-slides`, super_admin and manager; nav under Settings): pick up to 12 live listings (search by listing or seller name through `feed_products`), order them, give each an optional start and end, and save the list whole (`admin_hero_slides_save`); a pick that stops being live is marked and drops off the site by itself; with none picked the site shows popular live listings. `src/lib/heroSlides.ts`, `src/pages/HeroSlides.tsx`, `roles.ts`, `App.tsx`, `Shell.tsx`; `database.types.ts` gains the two RPCs and `feed_products` by hand. Checked: typecheck 0, production build; the buyer repo's `tests/local/buyer-minor-fixes-b.spec.ts` drives the page (save, reorder, schedule check, not-live marking, clear, support refused).
- 2026-10-14 (branch `fix/category-images-2026-10-14`; built and tested on the local stack; RELEASED 2026-10-14 after textile-spark-net's two migrations were applied and its site-config-snapshot deployed): **Category pictures.** Mitra: "the manager admin should be able to change the pictures of the categories on the buyer side". Settings › Category pictures (`/category-pictures`, section `category-images`, super_admin and manager read and write): New Arrivals' 12 tiles, and on the Categories page each category's banner and sub-category tiles (191 slots), each showing its picture or "Cosora's default", who changed it and when, with Upload / Replace and Use default. A picture is resized in the browser before upload (WebP, at most 800 px for tiles, 1600 × 900 for banners) and goes to `site-content/categories/`; a refused save removes the upload, and a replaced picture is removed after the row. The database decides (textile-spark-net migration `20261014090000_category_images`: `admin_category_images()`, `admin_category_image_set()`, four storage policies); each change is in the Admin Log and reaches the site in about a minute. Files: `src/lib/categoryImages.ts`, `src/pages/CategoryImages.tsx`, `src/lib/roles.ts`, `src/App.tsx`, `src/components/Shell.tsx`, `src/lib/database.types.ts`. Tested by textile-spark-net's `tests/local/buyer-minor-fixes.spec.ts` (a manager sets and resets pictures; support isn't offered the page).
- 2026-10-13 (docs only): `todo.md` drops the finished `delivery_team` line (released 2026-10-13). Finished todos are now removed, not moved (textile-spark-net `claude.md`, rule 10).
- 2026-10-13 (RELEASE): the Reported reviews queue, the Admin Log's Activity tab and the Delivery team role are live. textile-spark-net's six migrations were applied to production first (its changelog has the detail); `admin-invite` and `admin-staff` were deployed from this branch; the branch is merged to `main`.
- 2026-10-13 (Four ToDo items; branch `build/todo-batch-2026-10-13`, with the same branch in textile-spark-net, which holds the five migrations; built and checked on the local stack, **not released**): **A Reported reviews queue, an Activity tab on the Admin Log, and the Delivery team role.**
  - **Reported reviews** (`/review-reports`, section `review-reports`, super admin and support; `src/pages/ReviewReports.tsx`): one card per reported review with every report on it, and Open, Removed and Dismissed tabs. Dismiss leaves the review up; Remove needs a reason, deletes the review and tells its author. Who reported is shown to Cosora's team only. Backed by `admin_review_reports_list()` and `admin_review_report_decide()`.
  - **Activity** (`src/lib/activity.ts`, `src/components/AdminActivity.tsx`): the Shell records every page an admin opens, and VendorDetail, SupportTicket and ChatThread record the record opened, through `admin_activity_record()`. The Admin Log has two tabs now: "Changes and sign-ins" (as before) and "Activity" (a summary per admin, then the views). Super admins and managers only. A failed recording is logged to the console and never blocks the page.
  - **A recorded path is a link only when it stays in the panel** (`isPanelPath()` in `AdminActivity.tsx`; found by the commit security review the same day): one leading slash, no second slash, no backslash, no control character. Anything else is shown as text. The database refuses such a path as well (`admin.activity_path_ok()`).
  - **The staff notice changed** (`src/lib/activityNotice.ts`): it now says the pages and records an admin opens are logged, and that page visits are kept for 180 days.
  - **Delivery team** (`src/lib/roles.ts`): a new role with the Certificates section, read and write, and nothing else; in `TEAM_ROLES`, so a manager can give it. `admin-invite` and `admin-staff` name it in their own `TEAM_ROLES` and need a redeploy.
  - **Types:** `database.types.ts` has the enum value and the five new functions added by hand; regenerate from production after the migrations are applied.
  - **Checked:** typecheck 0, production build; the buyer repo's `tests/local/todo-batch.spec.ts` drives these screens, 2/2.
- 2026-10-13 (Favicon; branch `chore/new-favicon`): **The tab icon is the Cosora "C" mark.** Mitra sent one favicon for all three Cosora apps (white "C" on red). `index.html` inlines it as a 64px PNG data URI in place of the SVG monogram; still no `public/` folder. The `Logo` component inside the panel is unchanged.

- 2026-10-11 (Admin Log, staff notice; branch `admin-log/staff-notice`): **Staff are told their activity is recorded.** The sign-in page and "Choose your password" (the first screen a newly registered staff member sees) show one notice: sign-ins and the changes they make, including invites, refunds and revealed phone numbers, go into the Admin Log with the time and their name; super admins and managers read it; nobody can edit or delete an entry. The wording lives in `src/lib/activityNotice.ts` and claims only what is recorded today, so it must change when the per-admin view tracking Mitra asked for (pages visited, records opened) ships. Text only: the sign-in itself is unchanged. Verified: typecheck 0, build, and the sign-in page rendered locally at 1440 and 390 wide with every Supabase call answered in the browser (no errors).

- 2026-10-10 (Catalogue review; branch `fixes/catalogue-review`, merged to `main`; released the same day): **A Catalogues screen under Moderation.** Seller catalogues waited in review with no screen to decide them. `src/pages/Catalogues.tsx` (route `/catalogues`, section `catalogues`: read by super_admin, product_moderator and support, decided by super_admin and product_moderator) has Queue, Live and Rejected tabs, the cover, details, an Open PDF link and the seller on each card, Approve, Reject with a required reason and Pull down, and the Edited badge for a catalogue changed after a decision. It writes the status and reason directly, as Products and Videos do; the buyer repo's `20261010133347_catalogue_review.sql` adds `catalogues.rejection_reason` and the rules. The security review found the file address could be a `javascript:` link; the screen now renders a link or picture only for a web address, and the database refuses anything else. Checked: typecheck, build, the buyer repo's `tests/local/catalogue-review.spec.ts`.
- 2026-10-10 (Edits back to review; branch `fixes/rereview-and-followers`, merged to `main`; released the same day when Mitra said "release this now"): **Products and Videos show when a seller edited an item after it was approved or rejected, and what they changed.** The buyer repo's `20261010124955_listing_edit_rereview.sql` sends such an edit back to review and keeps a record; the queue card shows an **Edited** badge and the changes ("Price: 450 → 99", "Pictures: 1 added"), how many saves and when (IST). Approving or rejecting closes the record. `src/lib/listingEdits.ts` reads it through `admin_listing_edits()` and shows nothing before the migration is applied; `src/components/ListingEditNotice.tsx` draws it. Catalogues have no screen here yet (logged in the buyer repo's securityflags). Checked: typecheck, build, and the buyer repo's `tests/local/listing-edits.spec.ts` (2/2) against this panel.
- 2026-10-10 (Full test after the release; branch `subscriptions/post-release-fixes`, merged to `main`; `admin-refund-payment` deployed as version 9): **`admin-refund-payment` reads `RAZORPAY_API_URL`** for Razorpay's address (unset, as in production, it is `https://api.razorpay.com`). It named the address in the code, so the local stack's mock never saw a refund and the refund path had never run in a test. No change for the panel or for production. The same test found, in the shared database, that a seller could advertise without paying and set the counts that rank their own listings; the fix is a migration in the buyer repo (`20261010060959_server_owned_columns.sql`, live since 2026-10-10, applied before either branch was pushed). **What it changes for staff:** Ad review shows only campaigns that were paid for (a browser can no longer put one in the queue), a campaign you paused, suspended or rejected stays that way, and a catalogue reaches buyers only through Content approval. Nothing here calls anything differently. Details: the buyer repo's changelog and `documentation/securityflags.md`, same date.
- 2026-10-10 (Subscriptions release, part 2): **`admin-refund-payment`, `admin-invite` and `admin-staff` are deployed** from this repo's committed files with the Supabase CLI (versions 8, 11 and 4; each still needs a signed-in caller), and `main` carries the panel that uses what the release added: the worklists, figures, plan prices and complimentary plans on Subscriptions & billing; Feature switches; Billing details; My vendors and the Account manager role; priority in the support queue. Every switch is off until someone lists accounts on it.
- 2026-10-10 (Subscriptions release, part 1: the database): **the migrations these pages read are applied to production** (textile-spark-net's subscriptions P0 to P12, every switch off; its changelog of the same date has the list and how they were checked). Not yet: this repo's three functions (`admin-refund-payment`, `admin-invite`, `admin-staff`) are not deployed and `main` is not pushed, so the live panel is still the old one. Migration names in this file and in `src/lib` comments now carry their live versions.
- 2026-10-09 (Subscriptions complete test run, branch `subscriptions/p13-truth-pass`; found by textile-spark-net's `scripts/local-stack/surface-sweep.py`): **Vendors** loads again with many vendors: `fetchAccountStatuses` and `fetchVendorsByIds` send ids 100 at a time (`IN_CHUNK`, `chunks()` in `lib/accounts.ts`); one URL with ~550 ids outgrew the gateway's limit. **Ads** asks for the review metrics only as super_admin or ads_moderator, and **Leads** for the lead-alert figures only as super_admin, manager or support (they were a 403 for the other roles on every visit). Checked: `npm run typecheck` 0, `npm run build`, the sweep (35 routes × 6 roles).
- 2026-10-09 (Subscriptions P12, branch `subscriptions/p12-admin-tooling`; built, not live): **Subscription tooling and figures** (textile-spark-net's `20261009194403_subscriptions_p12_admin_tooling`). Subscriptions & billing gains **At a glance** (`SubscriptionKpis`: paid plans by plan, recurring revenue a month, ending soon, grace days, churn, autopay share, payment trouble, complimentary plans, message delivery), **worklists** on the Subscriptions panel (Ending soon, In grace days, Payment trouble, Complimentary, Downgrades, Lapsed; plan filter, vendor search, server-side, 50 at a time), **Plan prices** (`PlanPricesPanel`: now or from a date, one waiting change per plan, history with reasons) and **Give a complimentary plan** (`GrantPlanModal`). Data in `src/lib/subscriptionAdmin.ts`; each panel hides itself until the migration is applied, and the list falls back to the plain one. `database.types.ts` carries the P12 shapes by hand. Checked: `npm run typecheck` 0, `npm run build`, the local browser spec.
- 2026-10-09 (Subscriptions P11, branch `subscriptions/p11-catalogue`; built, not live): **Bulk catalogue import** (textile-spark-net's `20261009150000_subscriptions_p11_catalogue`). **Feature switches** names the eleventh switch, "Bulk catalogue import"; it lists sellers. Imported products arrive in Product Moderation like any other. `database.types.ts` carries the P11 table and function shapes by hand. Checked: `npm run typecheck` 0, `npm run build`.
- 2026-10-09 (Subscriptions P10, branch `subscriptions/p10-visibility`; built, not live): **Featured listings, the spotlight and seal tiers** (textile-spark-net's `20261009194104_subscriptions_p10_visibility`). **Feature switches** names the tenth switch, "Featured listings, spotlight and seal tiers"; it lists the BUYERS who see them. `database.types.ts` carries the P10 function shapes by hand. Checked: `npm run typecheck` 0, `npm run build`.
- 2026-10-09 (Subscriptions P9, branch `subscriptions/p9-account-managers`; built, not live): **Account managers and priority support.** A new role, **Account manager** (a team role: managers may give it; `roles.ts`, `admin-invite` and `admin-staff` updated, functions not deployed). **My vendors** (`/my-vendors`; super admin, manager, account manager): the vendors each serves with plan, renewal, unread messages, call requests, CRM pipeline and VIP review due; replies (signed with the named manager's first name or "Cosora account team"), call outcomes, VIP concierge picks and monthly reviews; super admins and managers name a vendor's manager. **Support inbox:** a VIP or Gold seller's request is marked, first among those waiting, with its "reply by" time (`admin_support_priorities`). **Feature switches** names "Account managers and priority support". `database.types.ts` carries the P9 shapes by hand. Checked: `npm run typecheck` 0, `npm run build`, and the buyer repo's local spec `subscriptions-p9`.
- 2026-10-09 (Subscriptions P8, branch `subscriptions/p8-crm`; built, not live): **The CRM.** textile-spark-net's `20261009193707_subscriptions_p8_crm` gives Silver and above a CRM, with analytics and WhatsApp follow-up reminders on Gold and VIP. Staff can't read sellers' CRMs (P9's account-manager workspace will show a summary). **Feature switches** names the eighth switch, "CRM". `database.types.ts` carries the P8 shapes by hand until regenerated. Checked: `npm run typecheck` 0, `npm run build`, and the buyer repo's local spec `subscriptions-p8`.
- 2026-10-09 (Subscriptions P7, branch `subscriptions/p7-overseas`; built, not live): **Overseas requirements.** textile-spark-net's `20261009180220_subscriptions_p7_overseas` shows a requirement from a buyer outside India to Gold and VIP sellers only, VIP first. **Leads**: a requirement's detail (`admin_lead_detail`, which gains `overseas`) shows "overseas · <country>" and, during VIP's head start, until when only VIP sellers see it. **Feature switches** names the seventh switch, "Overseas requirements". `database.types.ts` carries the P7 shapes by hand until regenerated. Checked: `npm run typecheck` 0, `npm run build`, and the buyer repo's local spec `subscriptions-p7`.
- 2026-10-09 (Subscriptions P6, branch `subscriptions/p6-lead-alerts`; built, not live): **Lead alerts.** textile-spark-net's `20261009175832_subscriptions_p6_lead_alerts` tells vendors when a buyer's requirement suits them, by the channels their plan includes. **Leads** gains a **Lead alerts** panel (`LeadAlertsPanel`, from `admin_lead_alert_stats()`) with the last 7 days: requirements matched, alerts and vendors told, how many went out as they happened, why the rest were held, what is waiting for the daily summary, and the last matching error (a failed match never stops a requirement being posted). It shows nothing before the migration, or to a role the figures aren't for (super admin, manager and support see them). After the commit's security review it also counts requirements that told nobody because of the buyer's daily limit (one account's requirements raise alerts at most 5 times in 24 hours). **Feature switches** names the sixth switch, "Lead alerts". `database.types.ts` carries the P6 shapes by hand until regenerated. Checked: `npm run typecheck` 0, `npm run build`, and the buyer repo's local spec `subscriptions-p6`.
- 2026-10-09 (Subscriptions P5, branch `subscriptions/p5-ad-reach`; built, not live): **Ad reach by state.** textile-spark-net's `20261009175317_subscriptions_p5_ad_reach` gives each campaign the states it reaches (`advertisements.target_states`) and, on VIP, countries outside India (`target_countries`), held to the vendor's plan in the database. In the **Ads review queue** a campaign's details now show "Target states" (or "All of India") and "Countries outside India" beside the older "Target cities", with a line on who sees a state-targeted campaign. **Feature switches** names the fifth switch, "Ad reach by state". The queue reads the two new columns, so the migration is applied before this ships. `database.types.ts` carries the P5 shapes by hand until regenerated. Checked: `npm run typecheck` 0, `npm run build`, and the buyer repo's local spec `subscriptions-p5` (the switch name and the review queue).
- 2026-10-08 (Subscriptions P4, branch `subscriptions/p4-lifecycle`; built, not live): **Reminders, grace days and paused listings.** textile-spark-net's `20261009174748` and `20261009175141` add renewal reminders, 7 grace days after a plan's period ends, and a product status `paused` for listings over a vendor's plan limit. **Products** gains a **Paused (plan limit)** tab, for looking only: a paused listing has no Approve (the vendor's plan resumes it) and can still be rejected. **Subscriptions** marks an active plan whose period is over as in its grace days. **Feature switches** names the fourth switch, "Reminders, grace days and paused listings". **Reports** colours "paused" in Products by status. An admin's cancel or plan change now pauses the vendor's listings over the new limit by itself (a database trigger), where the switch allows the vendor. `vendor_profiles.plan_expires_at` (shown on Vendors and Vendor detail as the seal's date) now runs to the end of the grace days. `database.types.ts` carries the P4 shapes by hand until regenerated. Checked: `npm run typecheck` 0, `npm run build`, and the buyer repo's local spec `subscriptions-p4` (the switch name and the Paused tab).
- 2026-10-08 (Subscriptions P3, branch `subscriptions/p3-autopay`; built, not live): **Autopay.** textile-spark-net's `20261009174014_subscriptions_p3_autopay` adds autopay through Razorpay Subscriptions and makes `vendor_subscriptions.auto_renew` mean exactly that (every purchase used to set it true). On **Subscriptions** the "Auto-renew" column is now **Autopay** (on while the vendor has a Razorpay mandate that is set up, active or retrying a charge). **Feature switches** names the two new switches, "Email, WhatsApp and SMS delivery" and "Autopay", beside "Plan checkout", and each panel carries `data-testid="flag-<key>"`. **Billing incidents** gains two kinds through the same panel: an old autopay Razorpay wouldn't cancel (it could charge twice) and an autopay charge that wasn't the plan's amount. `database.types.ts` carries the P3 shapes by hand until regenerated. Checked: `npm run typecheck` 0, `npm run build`, and the buyer repo's local specs (`subscriptions-p0` drives Feature switches).
- 2026-10-08 (Subscriptions P2, branch `subscriptions/p2-notifications`; built, not live): **Notification delivery on System Health.** textile-spark-net's `20261008130000_subscriptions_p2_notification_delivery` adds the outbox that email, WhatsApp and SMS go out from. `NotificationDeliveryPanel.tsx` on **System Health** shows, per channel, whether the dispatcher's secrets configure its provider, what is due, retrying or being sent, and the last 24 hours' sent, failed and skipped, with recent failures in the provider's own words and masked addresses (`admin_notification_health()`: super_admin, vendor_ops). A super admin can **send a test** to their own address (`admin_notification_test()`, five an hour), so `roles.ts` gives `system-health` write to super_admin. A dispute's later Razorpay events now update its one billing incident, shown as "Razorpay: <status>". `database.types.ts` carries the P2 shapes by hand until regenerated. Checked: `npm run typecheck` 0, `npm run build`, and the buyer repo's local spec `subscriptions-p2` (the panel per channel; a test queued to the super admin's own address).
- 2026-10-08 (Subscriptions P1, branch `subscriptions/p1-billing-core`; built, not live): **Billing incidents, invoice documents and PDFs.** textile-spark-net's `20261009171650_subscriptions_p1_billing_core` completes every plan order in one database transaction and makes issued invoices unchangeable from any browser, admins included (a refund issues a credit note). On **Subscriptions**: a **Billing incidents** panel (`BillingIncidentsPanel.tsx`: `admin_billing_incidents()` for super, finance and support; `admin_billing_incident_resolve()` for super and finance, with a note that reaches the Admin Log) lists paid orders whose plan didn't activate, receipts issued without Cosora's GST details and disputed payments; the invoice list shows each document's type (tax invoice, receipt, test, demo), its exact total from `total_paise`, and a **PDF** button (the buyer repo's `invoice-render`, signed with the admin's own session). `admin-refund-payment` refunds `total_paise` when present; its note that no refund webhook exists is gone (the subscription webhook now finishes pending refunds). `database.types.ts` carries the P1 shapes by hand until regenerated. Checked: `npm run typecheck` 0, `npm run build`, and the buyer repo's local spec `subscriptions-p1` (incident resolved with a note; the PDF button returns a PDF).
- 2026-10-08 (Subscriptions P0, branch `subscriptions/p0-foundations`; built, not live): **Feature switches and Cosora's billing details.** textile-spark-net's `20261009171435_subscriptions_p0_foundations` adds `public.feature_flags` and `admin.billing_entity` with their RPCs. Two new pages: **Feature switches** (`/feature-flags`; super admins change a switch, with a reason that reaches the Admin Log; managers read), which first holds `subscription_checkout` (plan checkouts closed except for listed accounts while Razorpay is in test mode); and **Billing details** (`/billing-details`; super admins and finance admins), Cosora's legal name, address, GSTIN, PAN and SAC code for the tax invoice, checked in the form and again by the database (GSTIN checksum, state, PAN). `database.types.ts` carries the P0 signatures by hand until it is regenerated from production after the apply. Checked: `npm run typecheck` 0, `npm run build`, and the buyer repo's local spec `subscriptions-p0` (which drives both pages).
- 2026-10-07 (product moderation; branch `product-moderation/removal`, NOT merged; textile-spark-net migration `20261007160000` NOT applied): **Products: remove, flag and reinstate with a reason picked in the dialog; Moderation reasons page; managers moderate products.** `ProductModerationDialog` (reason required, details, preview), Removed tab, Reinstate, moderation history, keyset paging; `/moderation-reasons`; `roles.ts` (manager on `products`, section `moderation-reasons`); Admin Log names the reason table; `FlagLog` copy; `database.types.ts` by hand until regenerated. Checked against the local stack: textile-spark-net's `tests/local/product-moderation.spec.ts` 2/2; typecheck; build; copy audit adds nothing.

- 2026-10-07 (Ranking Part 1, F2 live): **The Admin Log names vendor capacity.** textile-spark-net's `20261007052605_vendor_type_location_capacity` adds `india_states`, the vendor's state code, type, capabilities and served states, and `vendor_capacity` (audited), so the log calls its rows "Vendor capacity". `database.types.ts` is regenerated from production.

- 2026-10-02 (Help & Support P6 live): **Fraud reports → Confirmed fraud now has data behind it.** textile-spark-net's `20261001140000` was run in the Supabase SQL editor (the tool declines it), so `admin_fraud_findings()` exists in production and a decided report writes its lasting record. `database.types.ts` is regenerated from production; the hand-written P6 entries are gone.

- 2026-10-02 (release, applied and deployed): **Staff registration, the P5 FAQ translations, the 7-day guarantee panel and the new KYC documents reach production.** textile-spark-net applied six migrations (`20261002104116` staff, `20261002104545`/`104949` P5, `20261002105236` documents, `20261002105804` plan changes and the guarantee, `20261002110739` content) and deployed `admin-staff` v1. `database.types.ts` is regenerated from production; P6's five functions stay hand-written and marked, because its migration (`20261001140000`) isn't applied yet (the Supabase tool declines it). Until it is, Fraud reports → Confirmed fraud shows nothing decided.

- 2026-10-02 (FAQ input; branch `faq-truth/registration-plans-refunds`, not merged): **Subscriptions → the 7-day money-back guarantee, and the KYC panel names the new registration documents.** textile-spark-net made three live FAQs true (its `documentation/changelog.md`, same date).
  - **"7-day money-back guarantee"** on `/subscriptions` (`RefundGuaranteePanel.tsx`): each open request with its seller, reason, total and payments. Refund each payment with Refund, which is `admin-refund-payment` as before (Razorpay, full amount); "Close and end the plan" stays off until every payment in the request is refunded, then `admin_refund_guarantee_close` cancels the subscription and tells the seller. Super admin and finance close; support sees the list. Hidden until textile-spark-net `20261002100100` is applied (PGRST202) or for a role it refuses (42501).
  - **A paid downgrade** shows under the subscription's period ("Silver (paid) from 1 Nov 2026"), from `vendor_subscriptions.scheduled_*`; the page loads without it before the apply (42703).
  - **KYC panel:** "Business registration" (with its kind and number, from `vendor_documents.detail`), "Aadhaar (masked)" with a reminder to check only the last 4 digits show, and "Product catalogue" for each file.
  - **Admin Log** names `refund_guarantee_requests`. `database.types.ts` gains the new columns, table and functions by hand; regenerate after the apply.

- 2026-10-02 (admin completion, Phase 12; database only, nothing in the panel changes): **Row-level security checks the caller once per query.** textile-spark-net `20261002072403_rls_per_statement` (applied) wraps `auth.uid()`, `is_admin()` and `admin_role()` in 87 policies so each runs once per statement instead of once per row, and gives ten tables one policy per command instead of a FOR ALL policy beside the SELECT one. Every page reads and writes exactly what it did: a before/after comparison of what each admin role, a buyer, a vendor and anon can reach in every RLS table found 0 differences in 1,020 cells (that repo's `test.md`).

- 2026-10-02 (admin completion, Phase 11; branch `admin-completion/p11-cleanup`, not merged): **Each admin role reads only what its section needs, and the dev seed is gone.**
  - **Database** (textile-spark-net `20261002064904_admin_least_privilege_reads`, applied 2026-10-02; harness 15 17/17 live): seven tables stop letting every admin role read every row. Vendor documents and contracts: super_admin, vendor_ops, support. Invoices and subscriptions: super_admin, finance_admin, support. Ad orders: those plus ads_moderator. Certificate orders: super_admin, finance_admin. Analytics events: super_admin. These are the roles `roles.ts` already shows each section to, so no page changes for the roles that can open it; Reports, Payments, Customers, Leads, Live Activity and Support read through definer functions and are unaffected.
  - A product moderator re-approving a rejected listing still gets the vendor's real plan cap: the cap triggers read the plan through a new definer helper, `vendor_cap_plan()`.
  - `src/lib/devSeed/store.ts` and `<DevSeedBanner>` deleted: nothing used them after Phase 10. `App.tsx` and `roles.ts` comments say so; README's role table gains the read gates, the Discounts row is real, and the dev-seed section keeps only the rule for any future fixture.
  - Regenerating `database.types.ts` waits for the pending textile-spark-net migrations (staff, P5, P6, plan changes): a regeneration now would drop their hand-added types.

- 2026-10-01 (Help & Support P7, the launch gate; branch `help-support/p7-fixes`, on top of P6; not merged): **Two fixes the local end-to-end run found.** The run itself is in textile-spark-net (`tests/local/`, `documentation/test.md`).
  - **A newly registered staff member could not get past "Choose your password".** Saving the new password through `admin-staff` (the Auth admin API) ends the account's sessions, so the panel's `refreshSession()` failed with "Invalid Refresh Token: Refresh Token Not Found" and the screen stayed. `setOwnPassword()` (`src/lib/staff.ts`) now signs in again with the new password; that session carries `must_change_password = false`.
  - **Confirming fraud needs a note.** On Warned, Suspended or Escalated to legal, the Fraud panel's note becomes "What they did (kept on the lasting record)" and Save waits for it. It is the line the Confirmed fraud record keeps after the report is deleted a year after filing; before, a decision saved without a note left the record saying "No note was written."

- 2026-10-01 (Help & Support P6; branch `help-support/p6-background`, on top of P5; not merged): **Support → Fraud reports gains "Confirmed fraud".**
  - One line per report decided as fraud: when, by whom, who it was, what they did (the reviewer's note), the amount and date, the outcome and the account's status then.
  - It stays after the report itself is deleted, a year after filing (textile-spark-net D-16, revised 2026-10-01). A decision later changed to "no action" shows as withdrawn.
  - It reads `admin_fraud_findings()`, from textile-spark-net `20261001140000` (rehearsed, not applied). Until that's applied the panel says no report has been decided as fraud.
  - `database.types.ts` gains the P6 functions by hand.

- 2026-10-01 (Help & Support P5, content; branch `help-support/p5-content`, on top of staff registration; not merged): **FAQs → a Seller Help tab, and Hindi and Gujarati in Edit.**
  - Seller Help is grouped by category like Buyer Help, with category suggestions taken from the open tab.
  - Edit has a Hindi and a Gujarati question and answer. Save sends `admin_faq_update`, then `admin_faq_set_translations`. A half-filled language is refused in the page, and a note appears when the English changes, because the database clears stored translations then.
  - The table shows `hi` and `gu` badges for the stored languages, read through `admin_faq_translations()`. If that function isn't in the database yet, the page still loads, without translations.
  - Needs textile-spark-net `20261001130000` (rehearsed, not applied). `database.types.ts` has the new functions and the `faqs.translations` column by hand; regenerate after the apply.

- 2026-10-01 (Staff registration; branch `admin-staff/registration`, not merged): **Admins → "Register a staff member" and the Staff directory.**
  - A manager or super admin enters a name, personal email, mobile number and role. The new `admin-staff` edge function generates the employee ID, the work email (the sign-in name) and a temporary password.
  - The password goes to the personal email by Resend, or is shown once to the registrar while Resend isn't set up.
  - At first sign-in, `RequireAdmin` shows "Choose your password" until the person replaces it.
  - The directory lists everyone registered here, with "New temporary password". Nobody can use it on their own account.
  - The Admin Log shows registrations and resets under "Staff directory".
  - It needs textile-spark-net's `admin_staff_registry` migration (rehearsed, not applied), and the function deployed.
  - `database.types.ts` gained the five `admin_staff_*` functions by hand, in the generator's format; regenerate after the apply.

- 2026-10-01 (Help & Support P4, live): **The Support section works against production.** The three
  support migrations are applied (textile-spark-net `20260930212818`, `…213143`, `…213451`), and
  `support-attachment-verify` is deployed. Rollout is Off, so the inbox is empty until a super admin
  opens it.
  - `lib/database.types.ts` regenerated from the live schema: 803 lines added, none changed. It
    replaces the hand-added function types, and adds the support tables and `csp_violations`.
  - Opened against production as demo-admin, read-only (writes aborted in the browser), at 1440 and
    390 wide: every Support page renders, and the Quick Guides language tabs switch without saving.
  - Layout fixes from that check: the hours rows in Support settings overflowed on a phone (the times
    now take their own row), and the inbox's "From" filter reads "All" instead of truncating.
  - Verified: `npm run typecheck` 0, `npm run build`.

- 2026-10-01 (Help & Support P4, review fixes): **Fixes from a review of the Support pages, before anyone has used them.**
  - Quick Guides: clicking Hindi or Gujarati saved the guide and closed the editor, because the kit's Tabs buttons were submit buttons. `Tabs` and the Modal close button are `type="button"` now, which fixes any form that holds them.
  - Replying with files: a retry after a failure reuses the files already checked and drops the one that failed, instead of uploading everything again. `uploadStaffFile` waits for a `clean` verdict, which the database now requires.
  - File links are signed for 5 minutes, so opening a photo or PDF now signs a fresh link, and audio re-signs when play starts on an old one.
  - A failed background refresh no longer replaces the request (or Support settings) with an error and loses a half-typed reply; a notice says it's showing the last version.
  - Callbacks: the date shows as booked in IST, not in the browser's time zone; a resolved callback isn't "overdue"; a callback booked for later shows "due in …" in the inbox.
  - Assign to: a request held by someone who left the support team shows their name, and "Nobody" frees it.
  - Status changes: the reason field is labelled, and the dialog keeps it when the database refuses.
  - Nav: Inbox is lit on a request page.
  - Copy: admins can test only while rollout is Staff testing; the billing topic is named as the table shows it.
  - Verified: `npm run typecheck` 0, `npm run build`.

- 2026-09-30 (Help & Support P4, branch `help-support/p4-admin-console`): **A Support section
  answers buyers' and vendors' requests. It runs on textile-spark-net's three support migrations
  (applied 2026-10-01, entry above), and rollout starts Off.**
  - **Nav:** a Support group first: Inbox (with the waiting count), Callbacks, Fraud reports,
    App feedback, Support settings. A Support-role admin lands on `/support`.
  - **`/support`** and the three boards (`pages/Support.tsx`): views (waiting on us, open,
    mine, unassigned, resolved, closed, all) with counts; filters for channel, topic, side,
    language and a search; test requests tagged, and hidden by unticking “Include test requests”; oldest waiting first; live
    updates; a notice while rollout is Off or Staff.
  - **`/support/:ticketNo`** (`pages/SupportTicket.tsx`): the thread (photos, audio, PDFs as
    downloads; "checking" and "refused" states); reply or internal note with up to 5 files;
    take, assign, resolve, reopen, close with a reason; masked phones with a logged Reveal;
    callback attempts; fraud outcomes, with the vendor's flag log; feedback reviewed; the
    requester's account (Account controls for super_admin and support, the status badge for a
    manager); what the database gathered at opening; other requests; the history. Links to
    Accounts, Vendors and Chats show only to roles that can open them.
  - **`/support/settings`** (`pages/SupportSettings.tsx`): rollout (Off, Staff testing with up
    to 20 test accounts, Everyone, with the launch checklist before Everyone), hours, holidays,
    the phone and email Help shows, topics on and off (Subscription and billing, `vendor_billing`, asks first: D-11).
    super_admin changes; the database's `can_edit` decides.
  - **`/faqs` → Quick Guides** (`components/HelpGuides.tsx`): add, edit and delete guides in
    English, Hindi and Gujarati; active; "checked against the app".
  - `roles.ts`: sections `support` (read super_admin, support, manager; write super_admin,
    support) and `support-settings` (write super_admin). The Support role's label is
    "Support", no longer "Support (read-only)".
  - Admin Log: labels for the support tables, Quick Guides, and "Revealed a phone number".
  - `lib/support.ts` holds every call; `lib/database.types.ts` has the 23 new functions,
    added by hand until the types are regenerated after the migrations are applied.
  - Verified: `npm run typecheck` 0, `npm run build`. Not opened in a browser: the functions
    don't exist yet.

- 2026-09-30: **Articles have a real author, picked from a list.** The free-text Author box,
  which defaulted to "Cosora Team", is now a dropdown of the rows in `public.authors`: Cosora
  first (the default for a new post), then Anandita Mitra (CEO), Ishani Banerjee (CMO) and
  Abhishek Mitra (CTO). The post saves `author_id` through `admin_blog_post_save`'s new
  `p_author_id`; the Journal renders the byline, the author page and the author JSON-LD from
  that row (a Person for a named person, an Organization for Cosora). The three existing posts
  are on Cosora; reassigning one is a matter of picking a name and saving.
  - `lib/blogs.ts` `useBlogAuthors` reads the table directly: every author row is public, so an
    RPC gate would add nothing. There is no screen for editing authors; the rows are seeded by
    migration (textile-spark-net `20260929221659_blog_authors`) and change the same way.
  - Admin Log labels `public.authors` changes as "Blog author".

- 2026-09-30: **Blog categories get their own search fields, and saves stop losing data.**
  - Categories: the form now edits the search title and search description, with a preview
    and counters that follow the category rules, which differ from an article's: a category's
    search title is used exactly as written with no site name added, and the description is
    clamped to 158 at a whole word, exactly as the blog clamps it (`lib/blogSeo.ts`
    `categoryRenderedTitle`, `categoryRenderedDescription`). The Description box grows to six
    rows, since it now holds the category page's body copy. These two fields were already
    saved, but only by SQL; this is what lets editors fix thin category pages themselves.
  - Articles: saving an existing post no longer erases its `og_image`. The editor never loaded
    the field and always sent null.
  - The editor preview shows entities as the page does (`&plusmn;` as ±), and the counters
    decode every entity the way the blog now does.

- 2026-09-29: **The blog's search title counter counts what the page actually shows.** It
  measured the Search title field alone, but the blog appends " · The Cosora Journal" (21
  characters) to every article title, so every count read 21 short: the GSM article's
  66-character title showed "66 of 60" while its real `<title>` was 87. `lib/blogSeo.ts` now
  mirrors the blog's title and description logic in one place, including the legacy Markdown
  body fallback that two of the three live posts still use, and the preview shows the full
  tag. Verified byte-for-byte against the live `<title>` and meta description of every
  published post. The Categories tab's Description hint no longer claims the field is the
  search description; the separate search description overrides it when set.

- 2026-09-29 (admin completion, Phase 10): **The blog is editable.** The Cosora Journal at
  www.cosora.in/blogs is written here instead of by hand in SQL.
  - `pages/Blogs.tsx` reads and writes through `lib/blogs.ts` and the `admin_blog_*` RPCs.
    Three tabs: Articles, Categories and Landing page. The migrations are in
    textile-spark-net (`20260929114553` to `20260929123402`, renamed 2026-09-30 from
    `20260929120000` to `20260929120300` to match the versions Supabase recorded).
    - Articles: create, edit, reorder, publish, unpublish, schedule and delete. An article is
      built from ordered blocks (text, heading, list, image, table, FAQ, quote, call to action,
      divider), and the block order is the order it renders in.
    - Formatting is bold, italic, underline, a link and two font-size steps, applied by a
      toolbar over a textarea with a live preview. No editor dependency was added: the stored
      format is HTML, so a richer editor can replace the toolbar later with no data migration.
      Font size is two named steps rather than a picker, so an author cannot fake a heading
      with large text and cost the page its heading structure.
    - Images upload to `site-content/blog/<uuid>.<ext>`. Alt text is required on every article
      image, enforced by the database, not just the form.
    - Search appearance: a live preview of the title, address and description as a result will
      show them, character counts against 60 and 158, tags, a canonical link and a no-index
      switch. Blank fields fall back to the title and excerpt, so a post is never published
      without meta tags.
    - Categories: add, rename, describe and delete, each with its own search title and
      description because a category page is an indexable URL. Deleting refuses while articles
      still point at it.
    - Landing page: the hero banner shown above the masthead on the blog home.
  - `ui.tsx`: `Textarea` now forwards a ref, which the formatting toolbar needs to read the
    selection. No other component changed.
  - `AdminLog.tsx` names the three blog tables. `roles.ts` adds `blogs`, mirroring
    `admin.require_content_admin()`, super_admin only.
  - `database.types.ts` regenerated (additive).
  - Verified: `npm run typecheck` 0, `npm run build` 0. `copy-audit` reports 43 issues, all of
    them pre-existing in Leads, Payments and SystemHealth; none in the new files. Against the
    live database: every `admin_blog_*` RPC returns 401 to the anon key, the reserved slugs
    `category`, `page` and `api` are refused, an image block without alt text is rejected, and
    a second FAQ block on one article is rejected.


- 2026-09-29 (admin completion, Phase 10): **Discounts is real.** The dev-seed fixture is gone.
  - `lib/discounts.ts` and `pages/Discounts.tsx` on the `admin_discount_*` RPCs (textile-spark-net
    migrations `20260929080502` and `20260929084703`): codes for a plan, an ad campaign or the Verified
    Certificate, with their state, paid uses, checkouts in progress, the discount given, and each order
    that carried a code. Create and edit check the fields first; once a code is used, its text, discount
    and target are locked, as the database requires.
  - Payments: each ledger row shows what a discount code took off, the summary counts the discounted
    rows, and search matches a code (`admin_payments_ledger` gained `discount_paise` / `discount_code`).
  - `roles.ts`: the "dev-seed, no table yet" group is empty; `content` and `discounts` comments say what
    the database enforces. `database.types.ts`: the four RPCs, the ledger's two columns and the order and
    invoice discount columns, added by hand in the generator's order (regenerated in Phase 11).
  - `devSeed/discounts.ts` deleted. `devSeed/store.ts` and `DevSeedBanner` are now unused (Phase 11).
  - Verified from a local build with a made-up super_admin session, every request answered in the
    browser: the list and its stats, a create (a bad code stopped in the form, the saved body upper-cased
    with no id and no cap), a locked edit, switch off, the uses list, and the ledger's discount line.
    Typecheck and build pass; `dist` holds none of the fixture's codes.


- 2026-09-29 (admin completion, Phase 9): **Site content is real.** The dev-seed fixture is gone.
  - `pages/Content.tsx` reads and writes through `lib/siteContent.ts` and the `admin_site_*` RPCs. The migration and the `site-config-snapshot` edge function are in textile-spark-net (`20260928195051`).
    - Vendor dashboard banners only (Mitra's call): add, edit, reorder, turn on and off, schedule and delete; an optional image uploaded when the banner is saved; a destination that must be a path on cosora.in.
    - Theme: five colours and two fonts from the database's list, with live contrast ratios; Save is blocked below the floors (4.5:1 text on white, 3:1 white on each accent). "Revert to saved" and "Cosora defaults". The preview loads the chosen fonts.
  - `AdminLog.tsx` names the two tables. `roles.ts` notes that `content` mirrors `admin.require_content_admin()`.
  - `lib/devSeed/content.ts` is deleted. README: Content is real.
  - `database.types.ts` regenerated (additive).
  - Verified: `npm run typecheck` 0, `npm run build` 0; the bundle calls `admin_site_banners`, and no fixture string is in `dist/`. A local render with every Supabase request answered in the browser: the badges, the reorder and turn-off calls, the form's refusals, and the contrast floors blocking and allowing Save. Harness `13` in textile-spark-net: 15/15, rehearsed and live.

- 2026-09-28 (admin completion, Phase 8): **Live Activity shows the buyer site now.** It used to be only a link to Microsoft Clarity.
  - `pages/LiveActivity.tsx` reads `admin_live_activity()` through `lib/liveActivity.ts`. The migration is in textile-spark-net (`20260928145827`).
    - Visitors in the last 5 minutes and over a chosen window (15 minutes to 24 hours), signed in and guest.
    - Events per minute for the last hour (a Recharts bar chart on the token colours), and events by type.
    - The most-viewed products, the busiest sellers, and searches made by at least 3 different visitors.
    - It asks again every 30 seconds and pauses in a hidden tab. A seller links to its detail page for roles that can open it.
  - The Clarity links (dashboard, recordings, heatmaps) show when `VITE_CLARITY_PROJECT_ID` is set; otherwise the page says how to connect it.
  - `roles.ts` comments for `traction` updated; the section is unchanged (every role reads, nobody writes).
  - README: the Phase-4 sections table now marks Certificates and Live Activity real.
  - `database.types.ts` regenerated (additive).
  - Verified: `npm run typecheck` 0, `npm run build` 0; the bundle calls `admin_live_activity`. A local render with every Supabase request answered in the browser: every panel for super_admin and product_moderator, the role-gated seller link, the window switch, and polling that stops in a hidden tab. Harness `12` in textile-spark-net: 13/13, rehearsed and live.

- 2026-09-28 (admin completion, Phase 7): **Leads: the RFQ pipeline.** A new read-only page.
  - `pages/Leads.tsx` at `/leads`, under Insight in the nav. It reads `admin_leads_list()`, `admin_leads_summary()` and `admin_lead_detail()` through `lib/leads.ts`. The migration is in textile-spark-net (`20260928071643`).
    - Stage chips: new, unanswered, overdue, quoted, won, closed.
    - Filters: audience (marketplace or direct), age, and a debounced search. Keyset "Load more".
    - A detail modal with the request and its quotes.
    - Figures: waiting for a first quote, overdue, the median time to a first quote and the share answered within 24 hours, over a chosen window.
  - `roles.ts`: a `leads` section, read by super_admin, vendor_ops, product_moderator and support, written by nobody.
  - `pages/Accounts.tsx` opens pre-searched from `?q=`, so a lead's buyer link lands on that account.
  - `database.types.ts` regenerated (additive).
  - Verified: `npm run typecheck` 0, `npm run build` 0; the bundle calls `admin_leads_list`. Harness `11` in textile-spark-net: 16/16, rehearsed and live.

- 2026-09-28 (admin completion, Phase 6): **Customers is real.** The dev-seed fixture is gone.
  - `pages/Customers.tsx` reads `admin_customer_list()`, `admin_customer_segment_counts()` and `admin_customer_tags()` through `lib/customers.ts`. The migration is in textile-spark-net (`20260928070410`).
    - One row per customer account (Cosora staff left out), with segment chips counted in the database.
    - Server-side search, side, tag, segment and sort, 50 rows at a time.
  - The page refreshes the database summary on open (at most once every 10 minutes, no scheduled job) and shows "Data as of HH:mm" with a Refresh button.
  - **Tags:** super_admin and support create, apply, remove and delete them (`roles.ts` `customers` write is now those two). The Admin Log names them ("Customer tag", "Customer tag on an account").
  - Phone sign-in placeholder emails show as "Phone sign-in". A suspended account is badged.
  - `lib/devSeed/customers.ts` is deleted. `database.types.ts` is regenerated (additive).
  - Verified: `npm run typecheck` 0, `npm run build` 0; the bundle calls `admin_customer_list`, and no customer fixture string is in `dist/`. Harness `10` in textile-spark-net: 21/21, rehearsed and live.

- 2026-09-28 (admin completion, Phase 5): **Payments is a real ledger.** The dev-seed fixture is gone.
  - `pages/Payments.tsx` reads `admin_payments_ledger()` and `admin_payments_summary()`, in `lib/payments.ts`. The migration is in textile-spark-net (`20260928043917`).
    - One row per money movement: subscription payments, refunds as negative rows, unfinished checkouts, and ad and certificate orders.
    - Every amount is in paise. The totals use Reports' definitions and describe exactly the filtered rows.
  - Filters, a debounced literal search and keyset paging ("Load more", 50 rows at a time) run in the database, so the page doesn't grow with the data.
  - The Latest strip asks again every 30 seconds, pauses in hidden tabs, and says when it last asked.
  - Paid rows without a Razorpay payment id (demo-mode activations) are totalled and flagged, as on Reports.
  - `lib/money.ts` holds `inrFromPaise()`. `components/ui.tsx` adds tones for `abandoned` and `review`.
  - `lib/devSeed/payments.ts` is deleted. `database.types.ts` is regenerated (additive).
  - Verified: `npm run typecheck` 0, `npm run build` 0; the bundle calls the RPCs, and none of the payments fixture strings are in `dist/`. Harness `09` in textile-spark-net: 19/19, rehearsed and live.

- 2026-09-28 (admin completion, Phase 4a): **Vendor detail reads a vendor's private fields through `admin_vendor_private()`.**
  - A vendor's PAN, owner email, phone, WhatsApp and street address became private on Mitra's decision (2026-09-27). The migrations are in textile-spark-net (`20260927184250`, `20260927185902`); Phase 4b revokes the columns once both apps are live.
  - `pages/VendorDetail.tsx` selects public columns only and merges the eight fields from `admin_vendor_private()` (super_admin, vendor_ops, support, finance_admin). A refused role sees the public fields and a note. WhatsApp is shown too.
  - `lib/database.types.ts` regenerated from the live schema: the three new functions, `vendor_profiles.has_phone` / `has_whatsapp`, and `approve_vendor_content_bulk` gone.
  - Verified: `npm run typecheck` 0, `npm run build` 0, the bundle calls `admin_vendor_private`, and no file in `src/` selects a private column.

- 2026-09-27 (admin completion, Phase 3): **Whole review actions, videos-only bulk approval, one ad-reason list, plan changes with reasons, Reports from the database.**
  - `pages/ChatReview.tsx`: Block is one call, `block_account_from_review()`. The two-request flow, and its "suspended but still pending" recovery message, are gone.
  - `pages/Videos.tsx`: "Approve all videos for vendor" uses `approve_vendor_videos_bulk()`, which returns the count; the modal says videos only. The before-and-after recount is gone.
  - `lib/adReasons.ts` (new): `useAdReasonCodes()` reads `admin_ad_reason_codes()`.
    - `components/AdReviewQueue.tsx` uses it instead of a hardcoded list, requires a note for Request changes, and labels codes in the decision history.
    - `pages/Ads.tsx`: Pause and Reject pick a code and take an optional note. The takedown reason on a card shows the label.
  - `pages/Subscriptions.tsx`:
    - The plan select and Cancel open a modal that asks for a reason and explains the effect, then call `admin_subscription_change_plan()` / `admin_subscription_cancel()`.
    - Subscriptions and invoices load 50 at a time.
    - The direct `vendor_subscriptions` UPDATE is gone.
  - `pages/Reports.tsx`:
    - One `admin_report_summary()` call instead of six whole-table reads, with a revenue window.
    - The headline is revenue net of GST, with GST shown separately.
    - A note flags income with no gateway payment id.
  - `pages/AdminLog.tsx`: shows an entry's reason, and names `subscription_plans` changes.
  - `components/AccountStatus.tsx`: your own account shows why you can't change its status (the database refuses it).
  - `lib/geo.ts`: "Delhi NCR", "NCR", "National Capital Region" and "Greater Noida".
  - `vercel.json`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`.
  - `lib/database.types.ts`: regenerated from the live schema (additive).
  - **The database side:** textile-spark-net migrations `20260927182120`, `…182524`, `…182703`, with harnesses `05` and `06` (see its `test.md`).
  - **Verified:** `npm run typecheck` 0, `npm run build` 0.

- 2026-09-27 (admin completion, Phases 1 and 2): **The database now enforces each admin role's writes, and System Health shows every scheduled job.**
  - **Phase 1 (database only, textile-spark-net migrations `20260927145549`, `…150304`, `…150657`, `…150904`).** Nothing in this panel changed, but these actions are now refused for roles `roles.ts` never offered them to:
    - A write policy's admin arm names its roles:
      - plans → super_admin, finance_admin;
      - quotes → super_admin;
      - videos → super_admin, product_moderator;
      - profiles delete → super_admin;
      - campaigns → review RPCs only;
      - KYC documents and buyer profiles → read-only for admins.
    - Moderators change a listing's or video's status and rejection reason only, and a rejection needs a reason in the database too.
    - Plan columns → super_admin and finance_admin; the ad badge → super_admin.
    - Nobody deletes a reviewed campaign; ad counters move only through the ad server.
    - No admin changes their own account's status, and only a super admin changes another admin's (`AccountStatus` shows the database's refusal).
    - Chat flag patterns that match ordinary messages (`.*`, `\d+`) are refused with a reason (`ChatPatterns` shows it verbatim).
    - `certificate_dispatch()` checks the role first.
    - `admin_list_admins()` → super_admin and manager, the Admins page's audience.
  - **Phase 2.** All twelve database jobs were deleted on 2026-09-26. The essential ones came back (textile-spark-net `20260927153142`), with a daily 14-day prune of job history:
    - `pages/SystemHealth.tsx`:
      - A new **Scheduled jobs** panel from `admin_cron_status()` (`20260927154047`; super_admin and vendor_ops): each job's purpose, schedule, last run (with an "overdue" flag past twice its interval), 24-hour runs and failures, and last message.
      - A warning when the embedding-health history has had no new sample for 20 minutes. A sample that stops arriving looks exactly like a healthy one that hasn't changed.
      - The health RPC is now called typed, since the generated types include it.
    - `lib/database.types.ts`: `admin_cron_status`.
  - **Verified:** `npm run typecheck` 0, `npm run build` 0. The database side was verified in textile-spark-net: harnesses `scripts/admin-completion/01`–`04` before, in the rehearsal and live; see its `test.md`.

- 2026-09-26 (scheduled jobs removed, in textile-spark-net): **Every scheduled database job was deleted, on Mitra's instruction.** Nothing in this panel changed. What those jobs kept current now changes only when someone acts: subscription expiry, ad schedules, the embedding pipeline's health history and alarm, and account-deletion processing. See textile-spark-net `documentation/ToDo.md`, "Restore the scheduled jobs".

- 2026-09-26 (managers assign teammates): **A Manager now adds, changes and removes teammates on the Admins page, in the five team roles only.** Mitra: "I'll assign the manager roles and then manager roles can assign teammates roles".
  - `roles.ts`: `TEAM_ROLES` (Product moderator, Vendor ops, Ads moderator, Finance admin, Support) and `assignableRoles()`. The `admins` section now reads and writes for `manager`.
  - `Admins.tsx`: every role picker offers what the signed-in admin may give. For a manager, super admins, other managers and their own row are read-only ("Super admin only"), with Remove disabled.
  - `admin-invite` v8: admits a manager. It refuses a non-team role, or an existing super admin, manager or self, before creating an account or sending an email. It calls `admin_grant` with the caller's token, so the database decides and the Admin Log records the grant as the caller's. `grantAdmin` is an arrow function now, which clears its two type errors.
  - The rule itself is in the database: textile-spark-net migration `20260925210601`.
  - Verified in textile-spark-net: rehearsal 28/28, live check 35/35 (`scripts/manager-team-roles-check.mjs`), specs `admins-manager` 2/2 and `admin-log` 3/3, with a mutation check. Typecheck 0, build 0.

- 2026-09-25 (My Profile flag-fix pass · MPF-26, MPF-23): **An Admin Log, for super admins and a new Manager role, and a System Health panel for analytics events that couldn't be recorded.**
  - **`pages/AdminLog.tsx`** (`/admin-log`):
    - every admin change, panel sign-in and sign-out, invite and refund, newest first;
    - who and their role, IST date and time, what (area and id), and each changed field before → after;
    - filters for admin, area, action and dates, and older entries on demand;
    - an "Admin Log" nav item under Settings.
  - **`lib/roles.ts`:** the `manager` role ("Manager") and the `admin-log` section, readable by super_admin and manager, written by nobody. A manager sees the Admin Log and the all-role Reports and Live Activity, nothing else.
  - **`Login.tsx`** and **`hooks/useAdminSession.tsx`** record sign-in and sign-out through `admin_audit_session()`, best effort.
  - **`supabase/functions/admin-invite`** (deployed v7) and **`admin-refund-payment`** (v5) record each invite and each refund attempt through `admin_audit_record()`, because they write with the service-role key. Deployed sources were compared first: invite matched HEAD, and refund differed only by two em dashes in error strings.
  - **`pages/SystemHealth.tsx`:** an "Analytics events refused" panel from `admin_engagement_event_failures()`, last 7 days.
  - **`lib/database.types.ts`:** `manager`, and the five new functions.
  - **The database does the recording** (textile-spark-net migrations `20260925173658` and `20260925174031`): a trigger on every table this panel writes, append-only.
  - **Verified:** `admin-log.spec.ts` 3/3 (super_admin, manager, product_moderator); it fails when the manager's access is removed. `npm run typecheck` 0, `npm run build` 0.

- 2026-09-24 (My Profile brief · Phase 23, Phase 9 Q2): **The FAQ page no longer says changes go live "as soon as they're saved". The site now reads FAQs from a CDN snapshot, so it says "within about a minute".**
  - `pages/Faqs.tsx`: that one sentence, and the header comment explaining why.
  - **Nothing about writing changed:** the same `admin_faq_*` RPCs. Each write now also fires `trg_faqs_snapshot` in the database, which rebuilds the three snapshot files through textile-spark-net's `faqs-snapshot` edge function (migration `20260924174051`).
  - **Measured:** the rebuilt file is at the origin 2–3 s after a save, and every visitor gets it within ~47 s.
  - **Verified:** textile-spark-net's `faqs-admin-editable.spec.ts` 1/1 against this panel (each of its 18 writes rebuilt the snapshots, all 200). `npm run typecheck` 0.

- 2026-09-24 (My Profile brief · Phase 22, Phase 9 Q3): **Support can add, edit, deactivate, reorder and delete FAQs, not just read them.**
  - `lib/roles.ts`: `SECTION_WRITE.faqs` is `["super_admin", "support"]`, matching the RPC gates.
  - `pages/Faqs.tsx`: the subtitle says support and super admin edit, and the header comment no longer says support reads only.
  - **The gate is in the database:** textile-spark-net migration `20260924170736_faqs_support_can_write.sql` (applied 2026-09-24) gives `admin_faq_add`, `_update`, `_delete` and `_reorder` the same support + super_admin predicate as `admin_faq_list`. This file only decides which buttons show.
  - **Verified:** textile-spark-net's new `tests/faqs-support-write.spec.ts`, 2/2 against this panel on :5174:
    - as support, on all three tabs: add, edit, move up and down, deactivate and delete, each call returning 200 and checked in the database;
    - as product_moderator: no FAQs nav entry, "Section not available" on `/faqs`, and 42501 from every `admin_faq_*` call;
    - with `SECTION_WRITE.faqs` put back to super_admin only, the support test fails;
    - `faqs-admin-editable.spec.ts` (super_admin) still 1/1. `npm run typecheck` 0.
  - **Until this repo is deployed,** the database allows support's writes but the live panel still shows support the read-only view.
  - **Not built:** an edit history. Nothing records who changed an FAQ after it was added, and the "Updated" column shows the creator (textile-spark-net MPF-26).

- 2026-09-24 (My Profile brief · Phase 15, MPF-5): **A deleted account shows as "deleted", not "active", and is offered no Suspend or Reinstate.** `'deleted'` (set only by `anonymize_account()` when a buyer's deletion cooling-off ends) is terminal: `set_account_status()` refuses it with 42501. Every screen here tested `=== "suspended"` and called anything else active.
  - `components/AccountStatus.tsx` exports `AccountStatusBadge`, now the one place `account_status` gets a label and a tone: active green, suspended red, deleted neutral grey, and any other value shown as itself.
  - It is used in `pages/Accounts.tsx`, the `<AccountStatus>` card and `pages/Vendors.tsx`. The Vendors list had the same bug; the brief named the other two.
  - `<AccountStatus>` for a deleted account:
    - no Suspend or Reinstate button;
    - a note that the account was deleted and anonymized, and that `set_account_status()` refuses any change;
    - no "What suspending actually stops" notice;
    - the ledger still shows.
  - The card is also on the vendor page. An Accounts row for a deleted account says "View", not "Manage".
  - `database.types.ts`: `account_status_type` gains `'deleted'`, matching the live enum.
  - Badges that appear only for suspended accounts (Ads, Products, Videos, Chats) were already right.
  - **Verified:**
    - textile-spark-net's new `tests/admin-deleted-status.spec.ts`, 2/2, against this panel. It rewrites demo accounts' status in the browser only, because no account is deleted and deletion can't be undone;
    - it fails against the previous code;
    - `profile-contact-privacy.spec.ts`'s panel test passes;
    - `npx tsc --noEmit --skipLibCheck` 0.

- 2026-09-24 (My Profile brief · deploy, MPF-19): **Live on `cosora-admin.vercel.app` (`main` `106f84c`), and the interim grant is revoked.**
  - The live bundle, `index-BzKTnSmz.js` (was `index-B920YuHP.js`), calls `admin_profile_search()` and `admin_profile_emails()` and no longer selects `email`.
  - textile-spark-net then revoked the interim signed-in grant (`20260923190354`). No client role can read `profiles.email` or `profiles.phone` now; this panel reads them only through the two admin functions.
  - **Verified against the live panel after the revoke:** textile-spark-net's `tests/profile-contact-privacy.spec.ts` found demo-buyer by email on Accounts, and the account history named the admin. The Chats search, a thread and the review queue resolved people.

- 2026-09-23 (My Profile brief · Phase 12, MPF-2): **Types only.** `database.types.ts` gains `log_call()`, now the only write path to `public.calls` (textile-spark-net migration `20260923182259`). This panel neither reads nor writes `calls`, so nothing else changes. `npx tsc --noEmit --skipLibCheck` 0.

- 2026-09-23 (My Profile brief · Phase 11, MPF-3): **Accounts, Chats, chat participants and suspension-history actors read emails through admin-gated RPCs. `profiles.email` and `profiles.phone` are no longer client-selectable, because they were readable with the public anon key.**
  - `Accounts.tsx`: the search is `admin_profile_search(term, 50)`: the name or email contains the term, or the id equals it. Searching by exact id now works here too.
  - `Chats.tsx`: the search resolves ids through `admin_profile_search(term, 500)`. Its own uuid check is gone, because the function matches ids.
  - `lib/chat.ts` `fetchParticipants()`: names and status from `profiles`, emails from `admin_profile_emails(ids)`.
  - `AccountStatus.tsx`: suspension-history actors through `admin_profile_emails()`.
  - `scripts/invite-branches-test.mjs`: finds the account through `admin_profile_search()`. Its old `.eq("email", …)` would now be refused, and because it ignored the error, it would have reported "no such account".
  - `database.types.ts`: the four new functions.
  - The functions admit any active admin: the same access every role had through the column. The migrations live in textile-spark-net: `20260923171821`, and the interim `20260923174653`.
  - **Production:** `cosora-admin.vercel.app` runs the old code, which was refused once the columns closed. The interim migration grants them back to signed-in users until this code is deployed; then textile-spark-net revokes it (MPF-19).
  - **Verified:**
    - textile-spark-net's `tests/profile-contact-privacy.spec.ts` drives this panel: Accounts finds demo-buyer by email, the account drawer's history names "Demo Admin", and the Chats search, a thread and the review queue resolve people, with every contact read returning 200.
    - `npx tsc --noEmit --skipLibCheck` 0.

- 2026-09-23 (My Profile brief · Phase 9, content): **FAQs page: the up/down arrows now step past hidden rows, and the Seller Registration tab says where its FAQs appear (`/seller`).** Andy's Seller Registration and Subscription FAQ content was loaded through this page's RPCs; see textile-spark-net's changelog.
  - **Reorder fix:**
    - A row's neighbour used to be the previous or next row in the table, hidden or not. A live FAQ could "move" past a deactivated one, and nothing changed on the live page.
    - The Subscription tab now has two deactivated rows (the answers Andy's content replaced), which is where this would have bitten.
    - Neighbours are now the previous or next row of the same visibility, within the group.
  - **Tab notes:** Seller Registration now reads "the seller landing page (/seller)…", and Subscription names `/subscription`.
  - **Verified:**
    - textile-spark-net's `tests/faqs-admin-editable.spec.ts`, whose Subscription reorder crosses those hidden rows: 5 consecutive passes after one unexplained failure.
    - `npx tsc --noEmit --skipLibCheck` 0.

- 2026-09-23 (My Profile brief · Phase 9): **New FAQs page (`/faqs`). A super_admin edits the FAQs on the buyer Help page and the vendor Subscription page, and changes go live with no deploy. It's the panel's first real (non-seed) content editor: Site content (`Content.tsx`) is still a dev-seed mock with no table.** The schema lives in textile-spark-net, in `20260923144549_faqs_admin_editable.sql` and `20260923150408_faqs_hide_created_by_from_clients.sql`, and is logged there.
  - **`src/pages/Faqs.tsx`**, built like `ChatReasons.tsx`: TanStack Query against the `admin_faq_*` RPCs, with every mutation through `assertWrote`. There's no raw table access, and clients have no write grant on `faqs`.
    - **Tabs:** one per surface with a count (Buyer Help, Subscription, Seller Registration). Each says where its rows appear, and Seller Registration says it isn't on a page yet.
    - **Add form:** Question and Answer. Buyer Help also has a required Category with suggestions from existing categories; the other surfaces are flat lists. A new row goes last on its surface.
    - **Tables:** one per category on Buyer Help, one table elsewhere. Each row has:
      - up/down arrows: a swap with the neighbour via `admin_faq_reorder`, disabled at a group's edges;
      - Edit, in a modal;
      - Deactivate/Reactivate: hidden from the apps, kept here;
      - Delete, with a confirm.
    - **Updated column:** the date and who created the row ("seeded" for the 17 migrated rows).
  - **`roles.ts`:** new section `faqs`.
    - SECTION_READ is super_admin + support, matching `admin_faq_list()`'s gate.
    - SECTION_WRITE is super_admin, matching the four write RPCs. Whether support should write is an open question for Andy. Widening it means changing the RPC gates and this line together.
    - Support gets the page with the standard read-only banner and disabled controls.
  - **`App.tsx`:** route `/faqs` behind `RequireSection section="faqs"`, and `faqs` added to the Landing order after `chat-reasons`.
  - **`Shell.tsx`:** an "FAQs" item (CircleHelp) in the Settings group, after Block reasons.
  - **`src/lib/database.types.ts`:** the `faqs` table and the five `admin_faq_*` functions.
  - **Verified:**
    - textile-spark-net's `tests/faqs-admin-editable.spec.ts` drives this page as demo-admin (super_admin) on :5174. It adds, edits, reorders, deactivates and deletes on all three tabs, and checks that the buyer and vendor pages follow: 1/1, twice.
    - `npx tsc --noEmit --skipLibCheck` 0.
    - **Not exercised with a support login,** because none was available. The read-only view follows from `canWrite`, and the database gate (42501 for non-admins) is proven.
  - README: a new "FAQs" section and a status row.

- 2026-09-22 (Admin-schema separation · Phase 5c, IRREVERSIBLE): **`profiles.is_admin` / `profiles.admin_role` were dropped (textile-spark-net migration `20260922180000`, mirrored here byte-for-byte; live `20260922171801`). The panel needed no code change: production already used `admin_whoami` and the admin_* RPCs.**
  - `src/lib/database.types.ts` regenerated: −6 lines (the profiles fields). Typecheck 0; the probe fires 1.
  - **Verified live on `cosora-admin.vercel.app` after the drop, 16/16:** sign-in and identity via `rpc/admin_whoami`, roster, self-edit guard, search, promote, role change, demote, invite. No request named the dropped columns. A non-admin sees "Not an admin account".
  - admin-invite and admin-refund-payment: a non-admin gets 403, a super_admin passes.
  - The repointed harnesses give the same results as the Phase-A baseline: rls-matrix 60/60, rls-superadmin 11/11, chat-pipeline 72/72, invite-tests 9/9. The committed seed and cleanup scripts ran clean after the drop.
  - README sign-in and authorization notes now name `admin.admin_users`.

- 2026-09-22 (Admin-schema separation · pre-5c tooling): **The test and seed scripts now create, change and check admins through `admin.admin_users` instead of `profiles.is_admin` / `profiles.admin_role`, so the role-matrix harness keeps working after the Phase 5c column drop. The role matrix was re-proved unchanged against live while the columns still exist.**
  - **Repointed (7 scripts).**
    - `seed-test-admins.sql` keeps the profiles `email` write; the grant becomes an `admin.admin_users` upsert, plus `admin.shadow_admin_columns()`, so the legacy columns agree until 5c (a no-op after it).
    - `drop-test-admins.sql` deletes the admin_users rows explicitly. Its tally reports `prof_leftover`, `au_leftover` and `real_admins` from admin_users.
    - `invite-tests-cleanup.sql` un-promotes the demo users through admin_users + the shadow helper.
    - In `rls-matrix.mjs`, the escalation cell is now `admin_set_role(self, super_admin)`.
    - In `rls-superadmin.mjs`, role change, demote and promote-back use `admin_set_role`, `admin_revoke` and `admin_grant`.
    - In `chat-pipeline-matrix.mjs`, T7.6c self-grant goes through `admin_set_role`.
    - `invite-branches-test.mjs` reads admin state via `admin_list_admins`.
  - **Proof, against live, with the columns present.** The fixtures were seeded with the repointed seed. The pre-repoint (committed) and repointed harnesses were each run on the same fixtures and compared cell by cell:

    | Harness | Result | Cells differing |
    |---|---|---|
    | rls-matrix | 60/60 → 60/60 | 0 |
    | rls-superadmin | 11/11 → 11/11 | 0 |
    | chat-pipeline-matrix | 72/72 → 72/72 | 0 (identical per case) |
    | invite-tests | 9/9 | – |
    | chat-moderation-behaviour | all passed | – |
    | chat-moderation-matrix | all passed | – |

    The five escalation cells are still refused with 42501, now by the RPC instead of the trigger.
  - **Not run live, on purpose:** `invite-branches-test.mjs` and `invite-send-test.mjs`. They send real emails and create real auth users at the owner's inbox, and the branch test's `haspw` / `+cosora-otp` fixtures are seeded by nothing, so every branch would fall through to "new user". Both are repointed and syntax-checked only.
  - **Two teardown gaps found and fixed (pre-existing).**
    - `drop-chat-fixtures.sql` missed chat-pipeline's `chatfx-… support note` flags, which are written on a fixture conversation whose id is not `cf`-prefixed. They blocked `drop-test-admins.sql` through an FK.
    - `invite-tests-cleanup.sql` now says to run `drop-test-admins.sql` first. The matrix's flags reference the rlstest accounts, so running it first rolled the whole script back.
  - **Cleanup verified.**
    - 0 rlstest / chatfx / +cosora users; 0 leftover profiles; 0 admin_users test rows.
    - Admins are 3 = 3 with 0/0/0 drift, which is the 5c pre-flight.
    - Moderation data is back to baseline (patterns 3, reasons 7, reviews 1, suspensions 0, flags 1, notifications 42, demo thread 4 messages).
  - The seed was run with a locally computed bcrypt hash in place of `crypt(<plaintext>)`, so the fixture password never went through a tool call or SQL logs. The committed files are unchanged in that respect.

- 2026-09-22 (Admin-schema separation · Phase 5b): **The panel and both of this repo's edge functions stopped reading and writing `profiles.is_admin` / `profiles.admin_role`.** No migration.
  - `useAdminSession` calls `admin_whoami()`. "Signed in but no row" is still a non-admin identity, not an error.
  - `Admins.tsx` reads the roster through `admin_list_admins` and candidates through `admin_search_candidates`. set-role, promote and demote go through `admin_set_role`, `admin_grant` and `admin_revoke`. They raise on refusal, so `if (error)` replaces `assertWrote`.
  - The row type lost `is_admin`, and `admin_role` is never null now, so the "No role assigned" option is gone. The React self-edit and last-super_admin guards stay.
  - The footnote no longer claims the database will let you drop the last super_admin. Since 5a it refuses (42501).
  - `admin-invite` (v6) and `admin-refund-payment` (v4) authorize the caller through `admin_status_of`. Both fail closed. The pre-deploy check found only comment differences from the deployed versions.
  - `ResetPassword.tsx`: comment only.
  - **Exercised in a browser on the dev server, 16/16:** login and shell, whoami, the roster (3), the self-edit guard, search, promote to Support, role change to Ads moderator, demote, and invite. Zero requests read or wrote the profiles columns. A non-admin sees "Not an admin account".
  - **Edge functions live:** a non-admin gets 403 from invite and refund; a super_admin passes both. The test admin row was deleted.
  - Typecheck 0 (the probe fires 1); build passes.
- 2026-09-22 (Admin-schema separation · Phase 5a): **`admin-invite` now grants admin access through the new `admin_grant` RPC (textile-spark-net migration `20260922120000`, mirrored here byte-for-byte) instead of PATCHing `profiles.is_admin/admin_role` and relying on the mirror trigger. Deployed as v5. No panel code changed yet; the caller-authz read moves to `admin_status_of` in 5b.**
  - `grantAdmin()` makes two writes, in this order: `PATCH profiles {email}`, keeping the old email backfill and its "no profiles row matched" check, then `rpc/admin_grant`. A failure can leave a harmless email backfill but never a half-granted admin. The JSON payloads of all three branches are unchanged.
  - **Pre-deploy drift check:** deployed v4 differed from the repo only in three comment prefixes.
  - **Live:** demo-buyer got 403 forbidden. demo-admin promoting demo-vendor (a password account) returned `outcome:"promoted", emailSent:false`, and the roster RPC showed it. `admin_revoke` then removed it and the test row was deleted.
  - `src/lib/database.types.ts` +64 lines (the 7 RPCs). Typecheck 0 (the injected probe fires 1); build passes.
- 2026-09-22 (Admin-schema separation · Phase 4c): **The five chat-moderation and suspension tables moved into the `admin` schema (textile-spark-net migration `20260921190000`). The panel needed no code change, because 4b already made it RPC-only; this repo's scripts and types follow the move.**
  - **The production panel was verified after the move** in a real browser on `cosora-admin.vercel.app`. The keywords, patterns, reasons, review queue, chat thread, accounts and vendor-detail screens all load through the RPCs: 6 RPCs at 200, 0 direct table requests, no errors.
  - **Scripts:**
    - `chat-moderation-behaviour.mjs` now reads and writes through the RPCs. Case 7b's second pending review is filed by a participant's `submit_report` instead of a direct insert. It ran **17/17 green** against the walled database.
    - `chat-moderation-matrix.mjs` moved its five tables' cases onto the RPCs, with the allowed-role lists unchanged. It also fixes a latent bug: the resolve case passed `p_resolution`, not `p_verdict`, so it never reached the function.
    - `chat-pipeline-matrix.mjs` has about 30 sites on the RPCs, via small helpers (`reviews`, `onePending`, `addTerms`/`removeTerms`). T7.7 now asserts direct ledger writes FAIL (PGRST205), where before they matched 0 rows.
    - `drop-chat-fixtures.sql` uses `admin.*` and ran cleanly. It also removes the matrix's `zz-verify-%` reasons, which have no client delete path.
  - The two matrices need the seeded `rlstest-*`/`chatfx-*` logins, which are not seeded in production. Their converted cases were run with demo accounts instead.
  - `src/lib/database.types.ts` −249 lines (the five table blocks). Typecheck 0 (the harness fires 1 on an injected error); build passes.
- 2026-09-21 (Admin-schema separation · Phase 4b): **The chat-moderation and suspension screens now read and write `keyword_blocklist`, `flag_patterns`, `chat_block_reasons`, `conversation_reviews` and `account_suspensions` only through the Phase 4a RPCs (textile-spark-net migration `20260921090000`). There are no direct queries on those tables, and nothing on screen changed.** No database change.
  - **Nine files and fifteen call sites.** They are:
    - `ChatKeywords`: `admin_keyword_list` / `_add` / `_remove`.
    - `ChatPatterns`: `admin_flag_pattern_list` / `_add` / `_update` / `_remove`; `regex_probe` is unchanged.
    - `ChatReasons`: `admin_block_reason_list` / `_add` / `_update`.
    - `lib/chat.ts` (the reason picker): `admin_block_reason_list(true)`.
    - `ChatReview` and `ChatThread`: `admin_conversation_review_list`, by status or by conversation.
    - `AccountStatus` and `Accounts`: `admin_account_suspension_list`.
  - **Writes go through `assertWrote`**, including the inserts that used to check only for an error. `added_by`/`created_by` are no longer sent, because the RPC sets them to the caller.
  - **Rendering is untouched.** The RPCs return embedded data as flat columns. Each page folds them back into the shape it already rendered, so the JSX did not change. An embed is null exactly when its joined row is absent, as before.
  - **Proof.** A browser dump of 12 screens was taken before the change and after each table, with labelled fixtures so every screen had data: **identical text on all 12, every time.** The screens are the keywords, patterns and reasons lists, all five review tabs, a chat thread, Accounts, vendor detail with account status, and the reason picker. After the change the pages made 0 direct requests to the five tables.
  - Every write was exercised in the UI against the live project: keyword add/remove, pattern test/add/deactivate/activate/delete, reason add/edit/deactivate, review resume, and account suspend/reinstate. Each went through its RPC. Buyer, vendor and anon are refused on every RPC. All verification rows and notifications were deleted afterwards.
  - **No role loses anything.** Where the table used to return 0 rows, the RPC raises 42501. No screen reaches that path: the chat screens and Accounts are route-guarded to support/super_admin, which is exactly the set the policies admit, and `AccountStatus`'s history query only runs for them. `Accounts` still ignores a failed suspension read, as it did before.
  - Fixed the stale comment in `lib/chat.ts` saying support "may only read ACTIVE rows". `chat_block_reasons_select` has no active filter.
  - `src/lib/database.types.ts` was regenerated (+143 lines: the 12 RPCs, plus `lead_cap_used` from unrelated buyer-repo work). Typecheck 0 (the harness fires 1 on an injected error); build passes.
- 2026-09-16 (Admin-schema separation · Phase 3c): **`admin_flags` and `ad_review_log` moved into the `admin` schema (textile-spark-net migration `20260916090000`). The panel needed no code change, because 3b already made it RPC-only; this repo's scripts and types follow the move.**
  - **Production panel verified after the move** in a real browser on `cosora-admin.vercel.app`: flag log (including adding a note), the Reports flagged-items list and a campaign's decision history all render. Five RPC calls, all 200; 0 direct table requests; no page errors.
  - **Decision history is admin-only now (Q-4).** `admin_ad_review_log_list` refuses a campaign's own vendor with 42501. The panel is admin-only, so nothing visible changes.
  - **Scripts off the tables.** `scripts/ad-review-rls.mjs`: the log is read through `admin_ad_review_log_list` as admin; a new case checks the owning vendor is refused (Q-4); the two direct INSERT/DELETE-on-the-table deny cases are retired, since the table has no REST surface and they would pass vacuously on a 404. Ran **25/25** against a labelled fixture. `scripts/rls-matrix.mjs`: the note and forged-author cases now call `admin_flag_add`; forging an author means passing a parameter the function does not have, and PostgREST refuses it (PGRST202). `scripts/chat-pipeline-matrix.mjs` T6.8 uses `admin_flag_add` and checks the author; its no-op direct delete is removed, because fixture cleanup owns that. The converted cases pass 14/14 over REST with demo accounts. The full suites were not run, because they need seeded admin logins with a known password in production.
  - **Cleanup SQL targets `admin.admin_flags`:** `scripts/drop-test-admins.sql`, `scripts/drop-chat-fixtures.sql`. Both ran with no schema error.
  - **`src/lib/database.types.ts` regenerated:** −86 lines (the two table types); the RPC signatures remain. `npm run typecheck` 0; `npm run build` passes.
- 2026-09-15 (Admin-schema separation · Phase 3b): **The flagged-items log and the ad decision history no longer query their tables. Every read and write goes through the Phase 3a RPCs, and the screens render byte-identical data.**
  `admin_flags` and `ad_review_log` are moving behind the `admin` schema wall (Phase 3c), where a direct PostgREST query cannot reach them. This release takes the panel off the tables first, so the move changes nothing a moderator can see. No database change in this step.
  - **Four call sites, nothing else.** `FlagLog.tsx` read → `admin_flag_list(entity_type, entity_id)`; `FlagLog.tsx` add → `admin_flag_add(entity_type, entity_id, note)`; `Reports.tsx` newest 25 → `admin_flag_list(null, null, 25)`; `AdReviewQueue.tsx` decision history → `admin_ad_review_log_list(ad_id)`. A grep of `src/` finds 0 remaining `from("admin_flags")` / `from("ad_review_log")`. The panel never deleted a flag, so there is no delete path to move.
  - **The author embed is gone.** `admin_flag_list` returns `author_full_name` / `author_email` on each row, so both lists read those instead of `author:profiles!admin_flags_author_id_fkey(…)`. The label logic is unchanged: full name, else email, else "Unknown admin".
  - **Add note sends no `author_id` any more.** The RPC always writes `auth.uid()`, so a forged author is impossible rather than refused. The returned row goes through `assertWrote`, the same helper every other write uses. The "Not signed in" guard stays.
  - **`src/lib/database.types.ts` regenerated from the live schema:** +38 lines, the three RPC signatures only. The file's "GENERATED — do not hand-edit" header is kept.
  - **Verified, not assumed.** Signed in as demo-admin, the render projections were dumped before the change with the old queries verbatim and after it with the RPCs: the fields each screen shows, in order, for two flag logs, the Reports list and the decision history of all 21 campaigns that have one (27 rows). Result: **byte-identical**. Two labelled verification flags were seeded first so the flag views were not empty. `admin_flag_add` returned the new row authored by the caller, and it appeared first in both lists with name and email. **In a real browser** on this branch's dev server: the vendor detail flag log rendered the seeded note, a note added through the UI raised "Note added to log" and appeared first as "Demo Admin", Reports rendered all four notes, and a Scheduled campaign's history rendered `approved pending_review → scheduled`. Five RPC calls, all 200; **zero requests to `/rest/v1/admin_flags` or `/rest/v1/ad_review_log`**; no page errors. All verification flags were deleted afterward (`admin_flags` back to 0 rows). `npm run typecheck` 0 (probe-verified: one injected error reported exactly 1, then removed); `npm run build` passes.
  - **Scripts still query the tables directly, by design for now:** `scripts/ad-review-rls.mjs`, `rls-matrix.mjs`, `chat-pipeline-matrix.mjs`, `drop-chat-fixtures.sql`, `drop-test-admins.sql`. They test the tables' RLS and clean fixtures, so they are rewritten with the Phase 3c move, not before it.
- 2026-09-12 (Advertising System v3): **The panel gained the half of ad moderation that did not exist: review before publish.**
  This page used to carry a banner reading *"No pre-publish gate. Ads still auto-publish on
  payment, exactly as before."* That was true, and it was the problem. It is now false, and
  leaving it would have been the most misleading sentence in the panel — a moderator would
  believe live campaigns had been reviewed when nothing had ever reviewed them.
  - **New `Review` view** (`src/components/AdReviewQueue.tsx`), now the default landing tab
    on `/ads`, because it is the one with campaigns waiting on a person — and a vendor who
    has already paid is waiting behind each. Tabs: waiting for review, changes requested,
    scheduled, suspended. Queue ordered **oldest first**; newest-first would starve the
    campaign that has been waiting longest. Each row expands to creative, targeting,
    schedule and an append-only decision history from `ad_review_log`.
  - **Actions call RPCs, never a table write.** `approve_ad_campaign`, `reject_ad_campaign`,
    `request_ad_changes`, `suspend_ad_campaign` — all SECURITY DEFINER, all raising on
    refusal. `assertWrote` is gone from `Ads.tsx`: it existed to catch a silent zero-row
    UPDATE, and there is no longer one to catch. Approve returns **where it landed** —
    a campaign starting in the future becomes `scheduled`, and the toast says so rather
    than claiming it is live.
  - **Moderation view rewired too.** Pause/reject/resume now go through
    `pause_ad_campaign_by_admin` / `reject_ad_campaign` / `resume_ad_campaign`, so each
    takedown writes its `ad_review_log` row in the same transaction — the old single UPDATE
    could not, leaving the decision history blank exactly where a takedown happened.
    **"Restore to active" was removed from rejected campaigns**: undoing a review decision
    by forcing the status back would skip review entirely. A rejected campaign is
    resubmitted by the vendor and re-approved, which records both steps.
  - **Reason codes are a fixed vocabulary**, not free text, because the rejection-reason
    breakdown counts them and "misleading" vs "Misleading claims" would split one reason
    into two rows. The free-text note carries the detail and is what the vendor reads.
  - **Migrations** (applied live): `20260912120000` state model + INSERT-bound activation
    guard, `…0100` the nine review RPCs, `…0400` `ad_fraud_signals()` +
    `ad_review_metrics()`, `…0500` trust seals granted on approval instead of payment.
  - **Invalid-traffic signal is read-only.** The brief asked for flagged campaigns to be
    "routed to `suspend_ad_campaign`" and, one sentence later, said "never auto-block —
    human review only". Those are incompatible; suspending *is* blocking. `ad_fraud_signals()`
    ranks and surfaces, a human presses Suspend. It is a heuristic over session ids with no
    IP or device fingerprint available, and is labelled as one.
  - **Verified:** new `scripts/ad-review-rls.mjs`, **26/26** against the live database with
    real logins — a buyer refused every RPC, the campaign's own owner refused every
    moderator action and a direct `status='active'` write, an admin allowed, a vendor
    refused when resuming an **admin** pause, and `ad_review_log` INSERT/DELETE refused
    even for a super_admin. `npm run typecheck` → 0 errors (probe-verified).
- 2026-09-11 (Master Prompt 8, Phase 1): **No password is in this repository any more.**
  The demo accounts' shared password (demo-admin is a `super_admin`) was rotated in the
  live project, with sessions revoked; the old value now returns `invalid_credentials`.
  `scripts/chat-moderation-behaviour.mjs` had it as a literal. Twelve more scripts and
  both admin-creating seeds had the rlstest/chatfx fixture password as one. All now read
  `.env` through `scripts/lib/test-credentials.mjs` (`credential()`,
  `demoAccount()`). `seed-test-admins.sql` and `seed-chat-fixtures.sql` take the password
  from `current_setting('cosora.fixture_password')`, and a guard aborts them if it is
  unset. `.env.example` lists `DEMO_*_PASSWORD` and `FIXTURE_PASSWORD`; the README's
  verification steps say how to seed. No fixture account exists today, so nothing
  needed rotating there. `git grep -lF` for either old value → 0 files. The full account
  is in `textile-spark-net/documentation/securityflags.md`.
- 2026-09-11: **Both vendor-trust panels verified in a real browser, then committed and pushed.**
  `VendorKycPanel` (2026-09-08) and `VendorContractPanel` (2026-09-09) had lived only in a
  working tree — never committed — which is why a fresh clone of `origin/main` could not show
  them. Before pushing, `textile-spark-net/tests/mp7-admin-vendor-panels.spec.ts` drove this app
  at `/vendors/:id` as a super_admin, 3/3:
  - the Supplier agreement panel lists a vendor's two contracts at the same version, flags the
    duplicate, opens a drawn signature through a 5-minute signed URL (the URL resolves), and
    offers no edit or delete control;
  - a typed signature renders "typed — no image on file", with no "View signature" button;
  - on the KYC panel, **Reject** on a PAN (with a reason) writes `verified = false`, the reason
    and `reviewed_by` = the clicking admin; the vendor's own `/kyc` in the vendor app shows the
    reason; **Approve** then writes `verified = true` and clears it. This is the first time the
    approve/reject buttons have been clicked by a real admin session — every earlier check was
    at the RPC layer.
  The login came from the environment (`DEMO_ADMIN_PASSWORD`), not from a file. See the
  buyer/vendor repo's `documentation/securityflags.md` (2026-09-11): the demo super_admin
  password ships in that app's production bundle and needs rotating.

- 2026-09-09: **The signed supplier agreement is finally visible here.** New
  `src/components/VendorContractPanel.tsx`, mounted on `/vendors/:id` under the KYC panel.
  Shows `agreement_version`, `signed_name`, the signing timestamp, and a 5-minute signed URL
  for the signature image — the same on-demand `createSignedUrl` pattern the KYC panel uses,
  because `business-docs` is private and has no public URL.
  - **Read-only, and that is a design constraint rather than a first iteration.**
    `vendor_contracts` has SELECT and INSERT policies and **no UPDATE or DELETE for anyone,
    admins included** — an editable contract is not evidence. A UI with an edit or delete
    control would advertise a capability the database refuses, so there is none. Two further
    guards sit behind that, both added on the app side the same day: the `vendor_id` FK is
    `ON DELETE RESTRICT`, and DELETE on `vendor_profiles` is now admin-only. Together they
    closed a hole where a vendor could destroy their own signed agreement by deleting their
    profile and letting the old `ON DELETE CASCADE` do the rest.
  - **A null `signature_url` is rendered as "typed — no image on file", not as a broken
    image or a blank.** Onboarding offers two ways to sign: draw on a canvas, or accept the
    auto-generated cursive rendering of the typed name. Only a drawn signature produces a
    file. A typed one is still a complete signature — `signed_name` + `agreement_version` +
    timestamp + the vendor's affirmative act — so the panel says which kind it is. Generating
    a picture of the typed name to fill the gap was considered and rejected: it would look
    like a signature the vendor never made.
  - **It warns when a vendor has more than one agreement**, and explains both ways that
    happens: a legitimate re-sign after the agreement text changed (different
    `agreement_version`), versus a duplicate at the SAME version left by a retried onboarding
    submit before `trg_vendor_contracts_one_per_version` existed. The duplicate cannot be
    deleted by anyone, so the panel tells the reviewer to read the newest.
  - **`vendor_contracts` had to be added to `src/lib/database.types.ts`** — the generated
    types here predate the table, so `supabase.from("vendor_contracts")` did not typecheck.
  - Verified: the panel's exact query returns both of a test vendor's rows when run through
    RLS as a `super_admin`, confirming `vendor_contracts_select`'s `is_admin()` branch. The
    rendered panel was verified in a browser on 2026-09-11 — see the entry above. (This entry
    originally said the panel could not be rendered because "no admin credentials are
    available". That was wrong: a super_admin demo login was in the buyer/vendor repo all along.)

- 2026-09-08: **KYC review — the counterparty to a promise the vendor app was already
  making.** New: `src/components/VendorKycPanel.tsx`. Changed: `src/pages/VendorDetail.tsx`,
  `src/lib/database.types.ts`.

  **The gap.** `/onboarding` in the vendor app tells a seller their documents are "submitted
  for review" and leaves `vendor_documents.verified = false`. Nothing in this panel could see
  one of those rows, let alone flip the flag — `VendorDetail` rendered `gstin`/`pan`/`cin` as
  text and stopped there. The promise had nobody on the other end of it.

  **Documents are private and read through a signed URL.** They moved out of the public
  `product-images` bucket into `business-docs` in the same pass (see the vendor app's log for
  the exposure that prompted it). An admin needs **no new policy** to read one:
  `business_docs_owner_select` is already
  `foldername(name)[1] = auth.uid() OR is_admin()`. That was verified against the live
  project *before* any UI was written — an admin session signed another vendor's KYC path and
  fetched it, 200. Signing happens on demand for the one document being opened, not for the
  whole list on mount, because a signed URL is a bearer token for five minutes.

  **The verdict goes through an RPC, not an UPDATE, and for two reasons.** The standing one
  is this repo's own rule: an UPDATE that RLS denies matches zero rows and returns success, so
  a refused write is indistinguishable from an applied one — the same reason `Products.tsx`
  and `Videos.tsx` use `approve_vendor_content`/`reject_vendor_content`. The new one is that
  `vendor_documents_all` is a permissive `ALL` policy (`vendor_id = auth.uid() OR is_admin()`)
  which let a **vendor** set `verified = true` on their own KYC from the browser. A trigger
  now refuses the review columns to non-admins and
  `set_vendor_document_verified(p_doc_id, p_verified, p_reason)` — SECURITY DEFINER, gated to
  support/super_admin — is the only writer. It raises on every failure path.

  **The write gate here is `canWrite(role, "accounts")`, not `"vendors"`.** The database gates
  this on support/super_admin (the `set_account_status` predicate), while the `vendors`
  section is vendor_ops/super_admin. Matching the button to the function keeps a disabled
  control from being the only thing standing between a wrong role and a 42501.

  **A rejection requires a reason and the vendor sees it.** The database refuses a rejection
  with an empty reason. `vendor_documents` gained `rejection_reason`, `reviewed_at` and
  `reviewed_by`, so "never reviewed" stays distinguishable from "reviewed and refused"; the
  reason renders on the vendor's own `/kyc` page and the vendor is notified. Approving clears
  it, mirroring `approve_vendor_content`.

  **Approving KYC does not grant the trust seal, on purpose.** The seal has exactly three
  additive sources and this is not a fourth — auto-granting would make the Manual verification
  card stop describing what buyers actually see. KYC status is shown as a row *inside* that
  card, labelled "does not grant a seal", because it is the context a human wants before
  pressing the button, not a substitute for pressing it.

  **Verified end to end against the live project**, not just in the browser: vendor uploads to
  `business-docs` → row carries a PATH → admin selects another vendor's row → admin opens the
  scan through a signed URL (200) → admin rejects with a reason → the VENDOR reads that reason
  back → admin approves → `verified` flips and the reason clears → both verdicts produced a
  `notifications` row. 8/8.

- 2026-09-06: **Phase 4 - one design system with a real dark mode, plus eight new
  sections.** A visual pass over every existing screen with zero behaviour change,
  and the UI for the sections Phase 2 will wire to real tables.

  **Nothing an existing page does changed.** Verified mechanically rather than
  asserted: every line in the 26 touched files matching a data-layer pattern
  (`supabase.`, `.from(`, `.select(`, `.update(`, `.rpc(`, `assertWrote`,
  `canWrite`, `useQuery`, `useMutation`, `invalidateQueries`, and the rest) was
  extracted before and after and compared. 340 statements, all identical, with a
  single exception: one em-dash inside a user-facing error string in
  `ChatReview.tsx`. No query, no mutation, no `assertWrote`, no role gate and no
  route moved.

  ### The design system

  - **`src/index.css` is now the single source of colour.** Every value is a CSS
    variable holding an `R G B` triplet, read through
    `rgb(var(--token) / <alpha-value>)` in `tailwind.config.js`. Before this, half
    the app wrote `text-slate-600` and the other half wrote `text-ink-muted`, which
    is precisely why it could not have a dark mode.
  - **A real dark mode**, as one set of variable overrides rather than a `dark:`
    variant on every utility, so the two modes cannot drift apart. Three-state
    control (Light / Dark / System) in the rail footer; `System` removes the
    attribute and lets `prefers-color-scheme` decide. `initTheme()` runs before the
    first render so a dark-mode admin never sees a frame of light chrome.
  - **The accent inverts and stays singular.** Near-black in light, near-white in
    dark: the same `brand` token, because a near-black accent is invisible on a
    near-black ground. Status tones are state, not accent, and are never used
    decoratively.
  - **WCAG AA, measured.** `scripts/theme-contrast-check.mjs` walks every token in
    both modes and computes the real ratio for each foreground/background pair the
    app actually uses. It found four failures on the first run and all four were
    fixed rather than waived:
      - `ink-faint` was 4.27:1 on the page ground, and it is the colour of every
        `<dt>` label in the app. Darkened to clear 4.5:1 on all three surfaces.
      - The caution status dot was 2.87:1, under the 3:1 WCAG asks of a non-text
        indicator. Darkened.
      - Input and outline-button borders measured 1.3:1. `line` and `line-strong`
        are decorative grouping hairlines and are allowed to be quiet, so a new
        `line-control` token was added at 3:1 for borders that IDENTIFY a control
        (WCAG 1.4.11), and card edges kept the light one.
      - The destructive button's red could not carry white text at 4.5:1, so
        `danger` is now its own token pair rather than the `critical` status tint.
  - **One radius scale and one type scale**, both documented in
    `tailwind.config.js`. `text-[1.55rem]` and `text-[1.75rem]` are gone.
    `scripts/copy-audit.mjs` fails on any arbitrary font size, any raw Tailwind
    palette colour, and any em-dash in user-visible text (comments are exempt, and
    it strips them properly rather than matching line prefixes).
  - **The component kit grew** so pages stop hand-rolling surfaces: `Page`, `Stack`,
    `Panel`, `Field`, `Attr`, `DataField`, `AttrGrid`, `Stat`, `Meter`, `Notice`,
    `StatusBadge`, `Checkbox`, `SkeletonList`, `ThemeToggle`. Products, Ads and
    Videos had each shipped a private copy of `Attr` and the three had already
    diverged.
  - **The nav is five collapsible groups**, not a 20-item scroll. Every `to` and
    every label is unchanged; only the grouping is new.
  - **Two latent bugs surfaced by the pass.** `ChatPatterns.tsx` carried two literal
    `0x08` backspace bytes where the copy meant to print a backslash-b, so the
    sentence explaining the POSIX word-boundary trap rendered with an empty
    `<span>` in the middle of it. And `scripts/smoke.mjs` imported Playwright from
    a path that no longer exists, so it would have thrown on its first line; that,
    its `.bg-amber-50` banner selector (now a stable `data-marker`) and its
    `../screenshots` output path are all fixed.

  ### Ads monitoring (real data, no schema change)

  A second view inside the existing `ads` section, inheriting its role gate. The
  brief asked for three figures and **two of them do not exist in this schema**,
  which `src/lib/adsAnalytics.ts` documents at length:

  - **There is no running spend and it cannot be derived.** Cosora ads are not
    auction-priced: `razorpay-create-order` charges `AD_PRICE[placement] x days x
    items` up front, a flat rupee rate. There is no CPM, no CPC and no
    per-impression cost anywhere, so `impressions x rate` would be an invented
    number. `advertisements.daily_budget` looks like a cap and is not one: it is
    written once as `prepaidTotal / days` and nothing decrements it. So the money
    figure is **revenue booked** from paid `ad_orders`, and the bars are a
    **schedule burn-down** of a campaign already paid for. Both are labelled as
    exactly that on screen.
  - **There is no conversions column**, so a "clicks with zero conversions" ratio
    cannot be computed. The flags report served-and-never-clicked and
    served-and-effectively-ignored instead, and the panel says plainly that these
    are not conversion metrics.
  - CTR of a campaign with zero impressions is `null`, not `0%`, and unmeasured
    vendors sort last rather than beside genuinely poor ones.

  ### Geography (real data, no schema change)

  MapLibre GL 5, OpenStreetMap raster tiles, no API key. Google's Heatmap Layer is
  deprecated and unavailable, so it was not an option. `vendor_profiles` has no
  coordinates, so city and state text resolves against a static gazetteer in
  `src/lib/geo.ts` in three tiers, and **the tier is reported**: exact city, state
  centroid (marked `approximate`, because a cluster in open scrub is the fallback
  and not a finding), or unplaced. Unplaced vendors are counted and listed, never
  dropped: "we could not read the address" must not look like "nobody is there".
  This is the one lazily-loaded route in the app, because maplibre is a third of
  the bundle and three of six roles cannot see the section.

  ### Five dev-seed sections

  Site content, Payments, Certificates, Discounts and Customers. All five are
  gated in `roles.ts`, routed in `App.tsx` and navigable from `Shell.tsx` now, so
  Phase 2 only has to swap the data source.

  - Each reads a store from `src/lib/devSeed/`, seeded in a development build and
    `[]` in production, following `notificationsStore.ts`'s pattern.
  - **The gate is at the declaration site, and that was load-bearing.** With the
    check only inside the shared `createDevStore`, Rollup inlined three of five
    call sites and kept the other two: the banner and discount fixtures shipped in
    the production bundle. `devSeed(SEED)` folds to `[]` at build time. Verified by
    grepping `dist/assets/*.js` for real seed strings, which is now the documented
    check after any change there.
  - Every seeded screen carries a `<DevSeedBanner>` in development so a fixture is
    never mistaken for a Cosora figure.
  - **Certificates is built on an unconfirmed decision** and says so on screen: it
    assumes a physical printed article that gets couriered. If it is a digital
    badge, the tabs collapse to issued and revoked. Gated to `super_admin` alone
    because `delivery_team` does not exist in the `admin_role_type` enum yet;
    `roles.ts` carries the note on exactly where to add it.
  - The Payments **Live strip does not animate**. There is no Realtime subscription
    in this repo and no table behind the screen, so a ticking animation would be
    theatre an admin would read as money arriving. It takes rows as a prop with no
    fetching of its own, so Phase 2 attaches a channel to its parent and the strip
    is unchanged. Its status chip says "not live yet, no subscription attached".

  ### Live Activity

  A link, not a feature. Microsoft Clarity, not PostHog, and only one: two scripts
  on the buyer site means two consent banners and two sets of numbers that
  disagree in meetings. No embed, because Clarity sends `X-Frame-Options:
  SAMEORIGIN` and sits behind a separate Microsoft login, so an iframe renders an
  empty box. No Cosora schema, no query and no tracking code in this repo.

- 2026-09-05: **Phase 0 — Video Closeups moderation. This panel could not act on
  `product_videos` at all.** New `src/pages/Videos.tsx`; `src/lib/roles.ts`,
  `src/App.tsx`, `src/components/Shell.tsx`, `src/pages/Products.tsx`, `README.md`,
  `index.html`.

  **The gap was not theoretical.** One real vendor video had been sitting in
  `under_review` since 2026-08-04 — a month — because nothing in this app queried
  `product_videos`. A vendor uploaded a clip, the trigger correctly forced it to
  `under_review`, and there was no screen anywhere that could approve or reject it. The
  moderation pipeline was complete on the database side and dead-ended in the UI.

  - **`"videos"` added to the `Section` union**, with `SECTION_READ` /`SECTION_WRITE`
    identical to `products` (`super_admin`, `product_moderator`, plus `support` read-only).
    Not a guess: `trg_product_videos_moderation` mirrors `enforce_products_moderation`
    clause for clause, so the same two roles are what the database will actually accept —
    which is the standard this file's header comment sets, since `roles.ts` is UX and the
    DB is the gate.
  - **A sibling section, not a sub-tab of Products.** Different table, its own `pvideos_*`
    RLS policies, its own trigger. Folding it into the Products page would have implied a
    shared gate that does not exist.
  - **`Videos.tsx` copies `Products.tsx`'s structure deliberately** — three tabs by status
    (`under_review` / `live` / `rejected`), a card per item, Approve / Reject, a modal with
    a required rejection reason, `assertWrote`-wrapped mutation, toast, query invalidation
    — and reuses `fetchVendorsByIds` for the vendor name/city the same way. It queries
    `product_videos` (`brand_line` as the caption, `products(name)` for the tagged product)
    and renders a thumbnail with a play affordance and in-panel playback, because a
    moderator has to actually watch the clip.
  - **Raw `.update({status, rejection_reason})`, not `approve_vendor_content()`, and the
    file says why.** Both RPCs exist and are correctly role-gated, but every other
    moderation screen here (Products, Ads, VendorDetail) writes the column directly and
    lets RLS plus the BEFORE trigger refuse it. Two conventions would be worse than one.
    The single thing the raw path does not inherit is the RPC's P0002 "only approve
    something that is `under_review`" guard — supplied here the way `Products.tsx` supplies
    it, by not rendering Approve on a row that is already live and keeping one status per
    tab.
  - **The vendor-wide button IS an RPC**, because bulk approval has no column-level
    equivalent. `approve_vendor_content_bulk(vendor_id)` returns `void` and flips **every**
    `under_review` row that vendor owns across `products`, `product_videos` **and**
    `catalogues` — so the label says so, and the mutation counts that vendor's pending
    videos either side of the call and reports what actually moved rather than claiming
    success on a no-op.
  - **No `<FlagLog />` on this screen, deliberately.** `admin_flags_entity_type_check`
    allows `('vendor','product','ad','conversation')` and **not** `'video'`. Adding one is
    a constraint migration, not a UI change.
  - **Routed** at `/videos` behind `RequireSection section="videos"`, with a "Video
    Closeups" nav entry in the Workspace group. `database.types.ts` already typed
    `product_videos` and every column used — checked, not regenerated.
  - **Verified in a real browser against the live project**, which is the whole point: the
    month-old pending video was approved and confirmed playing in the signed-out buyer feed
    (`readyState 4`, HTTP 206 range requests). Reject, the required-reason gate and the
    no-`video_url` case were exercised on a throwaway row that was then deleted.
  - **Follow-up the same day, from actually using the page.** That approved video turned
    out not to match its own listing — footage unrelated to its tagged product and category
    — and was rejected with a reason. Doing that surfaced a real bug in **both** screens:
    approving never cleared a stale `rejection_reason`, and `Products.tsx` and `Videos.tsx`
    both rendered the red rejection banner off `rejection_reason` alone, so a re-approved
    row could display as rejected while its own badge said `live`. Both now require
    `status === "rejected"` before rendering the banner (verified against a live row
    carrying a stale reason: the banner correctly does not show). The source-of-truth half
    — `approve_vendor_content` / `approve_vendor_content_bulk` nulling `rejection_reason`
    on approve — lives in textile-spark-net as
    `20260905170000_approve_vendor_content_clears_rejection_reason.sql`; it was recorded
    here as "not yet applied" because Supabase MCP was down that session. **It is applied**
    — confirmed live on 2026-09-05 in the ledger as version `20260905172020`, and both
    functions now carry `rejection_reason = null`. Note the local filename's timestamp
    (`20260905170000`) does not match the version the ledger recorded, which matters only
    if anyone ever links this project and runs `supabase db push`.
  - Also fixed while in the area: the dev server 404'd on `/favicon.ico` — there was no
    `public/` directory and no icon declared at all. Closed with an inlined
    `data:image/svg+xml;base64,…` favicon in `index.html` matching the real `<Logo>`
    monogram, so no new file was needed.
