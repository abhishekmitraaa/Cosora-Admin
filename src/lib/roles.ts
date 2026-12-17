import type { Database } from "./database.types";

export type AdminRole = Database["public"]["Enums"]["admin_role_type"];

export const ALL_ROLES: AdminRole[] = [
  "super_admin",
  "product_moderator",
  "vendor_ops",
  "ads_moderator",
  "finance_admin",
  "support",
  "manager",
  "account_manager",
  "delivery_team",
  "tech_team",
];

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "Super admin",
  product_moderator: "Product moderator",
  vendor_ops: "Vendor ops",
  ads_moderator: "Ads moderator",
  finance_admin: "Finance admin",
  // Was "Support (read-only)". Support has written chat reviews, FAQs, customer tags and
  // account status for a while, and since Help & Support (2026-09-30) it answers every
  // support request, so "read-only" was wrong everywhere it rendered.
  support: "Support",
  // MPF-26 (2026-09-25): a managerial role that reads the Admin Log. Since
  // 2026-09-26 it also adds, changes and removes teammates in TEAM_ROLES on the
  // Admins page. Since 2026-10-07 (Mitra) it moderates products in full and edits the
  // moderation reasons; it still sees no other moderation or commerce section.
  manager: "Manager",
  // Subscriptions P9 (2026-10-09): looks after vendors on Silver and above, on My vendors.
  account_manager: "Account manager",
  // 2026-10-13: prints and dispatches Verified Certificates, on the Certificates page only.
  delivery_team: "Delivery team",
  // 2026-12-17 (Mitra): gets the system alerts and reads System Health (buyer repo 20261217120100).
  tech_team: "Tech team",
};

/**
 * The roles a manager may give teammates (Mitra, 2026-09-26; account_manager since subscriptions
 * P9; delivery_team since 2026-10-13; tech_team since 2026-12-17). The same eight as admin.is_team_role() (migrations
 * 20260925210601, 20261009193949, 20261013100400 and 20261217120100), which
 * is what enforces it:
 * admin_set_role / admin_grant / admin_revoke refuse a manager anything else,
 * and refuse any change to a super admin, another manager, or the manager.
 */
export const TEAM_ROLES: AdminRole[] = ["product_moderator", "vendor_ops", "ads_moderator", "finance_admin", "support", "account_manager", "delivery_team", "tech_team"];

/** The roles this admin may hand out on the Admins page. */
export function assignableRoles(role: AdminRole | null): AdminRole[] {
  if (role === "super_admin") return ALL_ROLES;
  if (role === "manager") return TEAM_ROLES;
  return [];
}

export type Section =
  | "products"
  // Video Closeups. Moderated by the same two roles as `products`, and enforced
  // the same way — `trg_product_videos_moderation` mirrors
  // `enforce_products_moderation` clause for clause. A sibling of "products",
  // deliberately not a sub-tab of it: it is a different table with its own RLS.
  | "videos"
  // Seller catalogues (PDFs). The same two roles as products and videos, enforced the same way:
  // catalogues_moderation_guard (buyer repo, 20261010133347_catalogue_review).
  | "catalogues"
  // Premises photos a seller added (2026-11-13): reviewed before buyers see them, by the catalogue roles.
  // admin_premises_photo_review / admin_premises_photo_queue (buyer repo, 20261113100300_registration_admin).
  | "premises-photos"
  | "vendors"
  // Seller registrations waiting on Cosora (2026-11-13): overseas approvals and unreviewed documents.
  // admin_registration_queue / admin_vendor_registration_decide admit the vendors roles plus support.
  | "registrations"
  | "ads"
  | "subscriptions"
  | "reports"
  | "admins"
  // Chat moderation. These are the first sections where `support` is not
  // read-only — reviewing chats IS the support role's job, so the DB grants it
  // writes here that it has nowhere else.
  | "chats"
  | "chat-review"
  // Reviews that buyers or sellers reported (2026-10-13). Mirrors admin.review_moderator():
  // admin_review_reports_list() and admin_review_report_decide() admit super_admin and support.
  | "review-reports"
  | "chat-keywords"
  | "chat-patterns"
  | "chat-reasons"
  // Buyers' requirements wait for review before sellers see them (2026-10-17). Mirrors admin.require_rfq_reviewer()
  // (super_admin, product_moderator, manager); the reasons are written by managers and super admins
  // (admin_rfq_review_reason_save).
  | "rfq-review"
  | "rfq-reasons"
  // The reasons a listing is removed or flagged for (product moderation, 2026-10-07):
  // admin.product_moderation_reasons through admin_product_reason_save(), which admits
  // super_admin and manager. Product moderators read the list they pick from.
  | "moderation-reasons"
  // Buyer Help / seller registration / subscription FAQs (2026-09-23). REAL
  // DATA: public.faqs, written only through admin_faq_* RPCs. The first
  // admin-editable content that was never dev-seed.
  | "faqs"
  // DATA: public.attribute_definitions (Ranking F3), the category questions of the listing and requirement
  // forms. admin_attribute_save / admin_attribute_set_active admit super_admin only; managers read.
  | "attributes"
  // Account suspension, generalised. Not part of "vendors": buyers get
  // suspended too, and the role gate is different (support/super_admin via
  // set_account_status, NOT vendor_ops).
  | "accounts"
  // ── Added by the Phase-4 UI pass ────────────────────────────────────────
  //
  // Two kinds of new section live below, and the difference matters when
  // reading the gates:
  //
  //   REAL DATA, no schema change. `geography` aggregates vendor_profiles rows
  //   that already exist, so its gate mirrors an existing one exactly and the
  //   DB is already enforcing it. (Ads monitoring is NOT a section: it is a
  //   view inside "ads" and inherits that section's gate unchanged.)
  //
  //   DEV-SEED, no table yet. Empty since admin completion Phase 10, and the
  //   seed itself was deleted in Phase 11 (2026-10-02): every section here
  //   reads the database now. `payments` left this group on
  //   2026-09-28 (Phase 5), `customers` the same day (Phase 6), `content` on
  //   2026-09-29 (Phase 9) and `discounts` the same day (Phase 10). While a
  //   section was in it, its gate was UX only in a stronger sense than the rest
  //   of this file: there was no RLS behind it because there was nothing to
  //   apply RLS to.
  //
  //   `certificates` LEFT this group on 2026-09-13: certificate_orders exists,
  //   RLS is on it, and every write goes through certificate_fulfiller(), so
  //   its gate is now a mirror of a real SQL predicate like the rest.
  //
  // Aggregate view of vendor_profiles.city/state. Same roles as "vendors",
  // because it is the same rows read a different way.
  | "geography"
  // Embedding-pipeline health history. Infrastructure, not moderation: the page
  // is read-only, and the correct response to a bad status is to go and fix the
  // pipeline rather than to action anything here. Unlike the UX-only sections
  // noted above, this one IS enforced in the database —
  // admin_embedding_pipeline_health() carries its own is_admin() guard, so the
  // gate below is defence in depth rather than the only check.
  | "system-health"
  // Vendor-dashboard banners and the site theme (admin completion Phase 9).
  // admin_site_* admit super_admin only.
  | "content"
  // The pictures of the buyer site's categories: New Arrivals' "Shop by category" tiles and the
  // Categories page's banners and tiles (2026-10-14, Mitra named the manager). Its own section,
  // not part of "content": admin_category_images() / admin_category_image_set() admit
  // super_admin and manager (admin.require_category_image_admin), and "content" is super admins only.
  | "category-images"
  // New Arrivals' top carousel: which live listings it shows, in what order (2026-10-14). Same people
  // as the category pictures: admin_hero_slides() / admin_hero_slides_save() admit super_admin and
  // manager (admin.require_hero_slides_admin).
  | "hero-slides"
  // /search's trending list (2026-10-18; migration 20261018120000_search_trends in textile-spark-net):
  // what is published, with its counts, and the hidden terms. admin_search_trends() admits super_admin,
  // support and manager; admin_search_trend_hide/_unhide super_admin and support
  // (admin.require_search_trends).
  | "search-trends"
  // The public Cosora Journal at www.cosora.in/blogs: articles, categories and
  // the landing hero. Same gate as "content" because the admin_blog_* RPCs all
  // call admin.require_content_admin().
  | "blogs"
  // Transaction ledger. Distinct from "reports", which keeps its KPI view.
  | "payments"
  // Physical certificate fulfilment.
  | "certificates"
  // Discount codes on vendor purchases: plans, ads and the Verified Certificate
  // (admin completion Phase 10). admin_discount_* admit super_admin and
  // finance_admin, read and write, and refuse everyone else in the database.
  | "discounts"
  // Buyer/vendor CRM and segmentation. Distinct from "accounts", which is
  // suspension only.
  | "customers"
  // The RFQ pipeline (admin completion Phase 7): every buyer request's stage and
  // how fast vendors answer. admin_leads_* admit exactly these roles; super_admin
  // and product_moderator may also remove or flag a lead (RFQ/leads R3).
  | "leads"
  // Third-party website analytics. An external link, not a built feature.
  | "traction"
  // Every admin's changes and sign-ins, with date and time (MPF-26). Mirrors
  // admin_audit_log_list(), which admits super_admin and manager only.
  | "admin-log"
  // Help & Support (2026-09-30, textile-spark-net documentation/help-feature-plan.md):
  // the inbox, the ticket workspace, and the callback, fraud-report and feedback boards.
  // REAL DATA: public.support_* through the admin_support_* functions, which gate with
  // admin.support_can_read() (super_admin, support, manager) and
  // admin.support_can_write() (super_admin, support). Manager reads (Andy, D-08), and
  // every phone number it reveals is written to the Admin Log.
  | "support"
  // Hours, holidays, rollout, the contact details Help shows, and which topics are on.
  // Everyone who reads support may look; only a super admin changes it
  // (admin.require_content_admin() in each admin_support_set_* function).
  | "support-settings"
  // Feature switches (subscriptions P0, 2026-10-08): a new feature is turned on here,
  // for listed test accounts and then for everyone. admin_feature_flags() admits
  // super_admin and manager; admin_feature_flag_set() admits super_admin only.
  | "feature-flags"
  // Cosora's legal and tax identity on the tax invoice (subscriptions P0).
  // admin_billing_entity() and admin_billing_entity_save() admit super_admin and
  // finance_admin, read and write.
  | "billing-entity"
  // Account managers' workspace (subscriptions P9): the vendors they look after, messages,
  // callbacks, VIP concierge and success reviews. admin_am_* admit super_admin, manager and
  // account_manager (each checking the vendor is one the caller serves); only super admins
  // and managers name a vendor's manager (admin_am_assign).
  | "my-vendors"
  // The signed-in staff member's own alerts (Mitra, 2026-12-17: "make a seperate alerts option and all the alerts
  // should come there"): the system alerts addressed to them (public.notifications, audience 'staff', own rows by RLS)
  // and, for requirement reviewers, requirements waiting too long. Every role: each person sees only their own.
  | "alerts";

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * THIS FILE IS UX ONLY. IT IS NOT SECURITY.
 *
 * These maps decide which nav items render and which buttons are shown/disabled.
 * They are a convenience so an admin isn't offered actions that will fail. They
 * are NOT the access control — a user who edits their JS bundle, or calls
 * PostgREST directly with their JWT, bypasses every check in this file.
 *
 * The real gate lives in textile-spark-net's migrations
 * (20260717130000 / 20260717130100) and is enforced by Postgres on every write:
 *   - RLS policies gate WHICH ADMIN may write a row at all.
 *   - BEFORE triggers gate WHICH COLUMN may change (products.status,
 *     vendor_profiles.is_verified, profiles.is_admin/admin_role/account_status,
 *     advertisements.status, and the moderation reason columns).
 *
 * Consequently, no write path in this app relies on `canWrite` succeeding first.
 * Every mutation is sent to the database and its rejection is surfaced verbatim.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** Roles for which a section renders in the nav at all. */
const SECTION_READ: Record<Section, AdminRole[]> = {
  // Mirrors admin.product_moderation_can_read() (2026-10-07): manager moderates products.
  products: ["super_admin", "product_moderator", "manager", "support"],
  videos: ["super_admin", "product_moderator", "support"],
  catalogues: ["super_admin", "product_moderator", "support"],
  "premises-photos": ["super_admin", "product_moderator", "support"],
  vendors: ["super_admin", "vendor_ops", "support"],
  registrations: ["super_admin", "vendor_ops", "support"],
  ads: ["super_admin", "ads_moderator", "support"],
  subscriptions: ["super_admin", "finance_admin", "support"],
  reports: ALL_ROLES,
  // A manager manages teammates in TEAM_ROLES (admin_set_role and friends).
  admins: ["super_admin", "manager"],
  chats: ["super_admin", "support"],
  "chat-review": ["super_admin", "support"],
  "review-reports": ["super_admin", "support"],
  "chat-keywords": ["super_admin", "support"],
  "chat-patterns": ["super_admin", "support"],
  // Support READS this list — it has to, the reason picker is populated from it.
  // What support may not do is CHANGE it; that split lives in SECTION_WRITE.
  //
  // This said ["super_admin"] and the comment claimed support "may not even
  // READ" the table. chat_block_reasons_select is
  // `admin_role() in ('support','super_admin')`, so that was simply wrong, and
  // it hid the page from the role that uses its vocabulary daily.
  "chat-reasons": ["super_admin", "support"],
  "rfq-review": ["super_admin", "product_moderator", "manager"],
  "rfq-reasons": ["super_admin", "product_moderator", "manager"],
  "moderation-reasons": ["super_admin", "manager", "product_moderator"],
  // admin_faq_list() admits support + super_admin, the same audience as block
  // reasons. Support answers the questions buyers ask, so it reads what the FAQ says.
  faqs: ["super_admin", "support"],
  attributes: ["super_admin", "manager"],
  accounts: ["super_admin", "support"],

  // ── Phase-4 sections ───────────────────────────────────────────────────
  // Same three roles as `vendors`: this is the vendor list plotted, not a new
  // dataset, and anyone who may open Vendors can already read every city and
  // state it aggregates.
  geography: ["super_admin", "vendor_ops", "support"],
  // Must match admin_embedding_pipeline_health()'s own guard exactly — the RPC
  // raises 42501 for anyone else, so listing a role here that the DB refuses
  // would put a nav entry in front of a page that can only error. Deliberately
  // NOT support/finance/ads: a stalled embedding queue is not something those
  // roles can act on. The tech team since 2026-12-17 (its seven functions, buyer repo 20261217120100).
  "system-health": ["super_admin", "vendor_ops", "tech_team"],
  // Site banners and theme are brand-level configuration: super_admin only,
  // mirroring admin.require_content_admin() in the admin_site_* RPCs (admin
  // completion Phase 9). Widen both together if a marketing role is ever added.
  content: ["super_admin"],
  // Mirrors admin.require_category_image_admin(). Change the SQL gate and this line together.
  "category-images": ["super_admin", "manager"],
  // Mirrors admin.require_hero_slides_admin(). Change the SQL gate and this line together.
  "hero-slides": ["super_admin", "manager"],
  // Mirrors admin.require_search_trends(false). Change the SQL gate and this line together.
  "search-trends": ["super_admin", "support", "manager"],
  // Mirrors admin.require_content_admin() in every admin_blog_* RPC. Widen the
  // SQL gate and this line together; either alone is wrong.
  blogs: ["super_admin"],
  // Finance reads and acts; support reads, because "did this vendor's payment
  // land" is a support question. Mirrors the subscriptions split.
  payments: ["super_admin", "finance_admin", "support"],
  // NO LONGER DEV-SEED (2026-09-13). certificate_orders exists, and this gate
  // now MIRRORS A REAL SQL PREDICATE: certificate_fulfiller() and the
  // certificate_orders_read policy admit super_admin, finance_admin and, since
  // 2026-10-13 (buyer repo 20261013100400_delivery_team_access), delivery_team.
  // If these ever drift, the database wins and the admin sees a 42501.
  certificates: ["super_admin", "finance_admin", "delivery_team"],
  discounts: ["super_admin", "finance_admin"],
  customers: ["super_admin", "support", "finance_admin"],
  leads: ["super_admin", "vendor_ops", "product_moderator", "support"],
  // Live Activity: admin_live_activity() (admin completion Phase 8) admits every
  // active admin, plus links out to Microsoft Clarity. Every role, matching
  // `reports` - this panel already shows all-time revenue to every role, so site
  // traffic is not a narrower secret than what is on that page.
  traction: ALL_ROLES,
  // admin_audit_log_list() and admin_audit_log_actors() admit exactly these two.
  "admin-log": ["super_admin", "manager"],
  // Mirrors admin.support_can_read(). Change the SQL gate and this line together.
  support: ["super_admin", "support", "manager"],
  "support-settings": ["super_admin", "support", "manager"],
  // Mirror admin_feature_flags() and admin_billing_entity() exactly.
  "feature-flags": ["super_admin", "manager"],
  "billing-entity": ["super_admin", "finance_admin"],
  // Mirrors admin.am_staff(). Change the SQL gate and this line together.
  "my-vendors": ["super_admin", "manager", "account_manager"],
  alerts: ALL_ROLES,
};

/**
 * Roles the DB will actually let write in a section. Mirrors the SQL predicates
 * exactly — if these ever drift, the DB wins and the user sees a rejection.
 * `reports` is read-only for everyone (the flagged-items log is handled by
 * `canWriteFlags`, which every admin including support may do).
 */
const SECTION_WRITE: Record<Section, AdminRole[]> = {
  // enforce_products_moderation and admin.product_moderation_can_act(): approve, reject,
  // flag, remove. Reinstating a removal is super_admin and manager only (canEditReasons).
  products: ["super_admin", "product_moderator", "manager"],
  videos: ["super_admin", "product_moderator"],
  catalogues: ["super_admin", "product_moderator"],
  "premises-photos": ["super_admin", "product_moderator"],
  vendors: ["super_admin", "vendor_ops"],
  // Support decides registrations as it decides KYC documents (set_vendor_document_verified).
  registrations: ["super_admin", "vendor_ops", "support"],
  ads: ["super_admin", "ads_moderator"],
  subscriptions: ["super_admin", "finance_admin"],
  reports: [],
  // For a manager, only teammates in TEAM_ROLES; the Admins page offers no more.
  admins: ["super_admin", "manager"],
  // The chats overview is oversight only — every action lives in the queue.
  chats: [],
  "chat-review": ["super_admin", "support"],
  "review-reports": ["super_admin", "support"],
  "chat-keywords": ["super_admin", "support"],
  "chat-patterns": ["super_admin", "support"],
  "chat-reasons": ["super_admin"],
  "rfq-review": ["super_admin", "product_moderator", "manager"],
  "rfq-reasons": ["super_admin", "manager"],
  // admin.product_reasons_can_edit(): super_admin and manager.
  "moderation-reasons": ["super_admin", "manager"],
  // admin_faq_add / update / delete / reorder admit support + super_admin, the
  // same predicate as admin_faq_list (migration 20260924170736; Mitra's answer to
  // the 2026-09-23 open question). Support answers buyers' questions, so it keeps
  // the answers current. Changing this means changing the RPC gates AND this line;
  // either alone is wrong.
  faqs: ["super_admin", "support"],
  // The RPCs' own gate (migration 20261031100000): super admin only.
  attributes: ["super_admin"],
  // set_account_status() gates itself to these two, so vendor_ops sees the page
  // (it is reachable from a vendor) but not the actions.
  accounts: ["super_admin", "support"],

  // ── Phase-4 sections ───────────────────────────────────────────────────
  // An aggregate read of rows this app already lists. Nothing on the map
  // writes, for any role.
  geography: [],
  // The one write on System Health is a super admin sending a delivery test to their own
  // address (admin_notification_test, subscriptions P2, which checks super_admin itself).
  // The log tables are service_role-only with RLS on and no policies.
  "system-health": ["super_admin"],
  content: ["super_admin"],
  "category-images": ["super_admin", "manager"],
  "hero-slides": ["super_admin", "manager"],
  // Support and super admins already moderate what users write (chats, FAQs). Mirrors
  // admin.require_search_trends(true).
  "search-trends": ["super_admin", "support"],
  blogs: ["super_admin"],
  payments: ["super_admin", "finance_admin"],
  // Mirrors certificate_fulfiller() exactly.
  certificates: ["super_admin", "finance_admin", "delivery_team"],
  discounts: ["super_admin", "finance_admin"],
  // Tags only (admin completion Phase 6): admin_customer_tag_* refuse every
  // other role in the database. Nothing on the screen edits an account.
  customers: ["super_admin", "support"],
  // Remove (admin_lead_remove, reason required) and flag ('rfq'): super_admin and
  // product_moderator; the database refuses everyone else (RFQ/leads R3).
  leads: ["super_admin", "product_moderator"],
  // Read-only: nothing on Live Activity writes.
  traction: [],
  // Append-only, written by the database itself: nobody edits the log.
  "admin-log": [],
  // Mirrors admin.support_can_write(): claim, reply, resolve, callbacks, fraud outcomes,
  // feedback. Manager is read-only here (D-08).
  support: ["super_admin", "support"],
  // admin.require_content_admin(): super admins only.
  "support-settings": ["super_admin"],
  // admin_feature_flag_set(): super admins only. A manager reads.
  "feature-flags": ["super_admin"],
  "billing-entity": ["super_admin", "finance_admin"],
  // Messages, callbacks and notes: everyone who reads it, for the vendors they serve.
  "my-vendors": ["super_admin", "manager", "account_manager"],
  alerts: ALL_ROLES,
};

/** `role` is nullable: an is_admin user with no role yet fails closed everywhere. */
export function canSee(role: AdminRole | null, section: Section): boolean {
  return role !== null && SECTION_READ[section].includes(role);
}

export function canWrite(role: AdminRole | null, section: Section): boolean {
  return role !== null && SECTION_WRITE[section].includes(role);
}

/** The flagged-items log is the one table support may write (admin_flags_insert). */
export function canWriteFlags(role: AdminRole | null): boolean {
  return role !== null;
}

/**
 * Suspending / reinstating a buyer or vendor ACCOUNT (profiles.account_status).
 *
 * Not a section — it appears inside pages whose own section has a different
 * gate. VendorDetail is the case that matters: `vendor_ops` may write that page
 * (verification, the legacy vendor_profiles flag) but may NOT touch the account
 * status, because set_account_status() is gated to support/super_admin inside
 * the function. This mirrors that predicate; the RPC is what enforces it.
 */
export function canSuspendAccounts(role: AdminRole | null): boolean {
  return role === "super_admin" || role === "support";
}

/** Why a section is visible but its actions are not — shown in the read-only banner. */
export function readOnlyReason(role: AdminRole | null, section: Section): string {
  const label = role ? ROLE_LABELS[role] : "No role assigned";
  const allowed = SECTION_WRITE[section].map((r) => ROLE_LABELS[r]).join(" or ");
  if (!allowed) return `${label}. This section is read-only for every role.`;
  return `Read-only: you are signed in as ${label}. Changes here require ${allowed}, and the database will reject them otherwise.`;
}
