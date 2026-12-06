import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Notice, SkeletonList } from "@/components/ui";
import { RouteErrorBoundary } from "@/components/RouteErrorBoundary";
import { useRfqReviewStatus } from "@/lib/rfqReview";
import { useAmInboxStatus } from "@/lib/accountManagers";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Newspaper,
  Activity,
  TrendingUp,
  Ban,
  BarChart3,
  Boxes,
  ChevronRight,
  CircleHelp,
  Clapperboard,
  BookOpen,
  CreditCard,
  Award,
  HeartPulse,
  History,
  Flag,
  LogOut,
  Map,
  Megaphone,
  Menu,
  MessagesSquare,
  Palette,
  Images,
  GalleryHorizontal,
  Receipt,
  Regex,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Store,
  Tags,
  Landmark,
  ToggleRight,
  UserCog,
  Users,
  X,
  Inbox,
  Headset,
  PhoneCall,
  Siren,
  Lightbulb,
  Clock,
  Handshake, ClipboardCheck, ListChecks, BadgeCheck, Camera
} from "lucide-react";
import { useAdminSession } from "@/hooks/useAdminSession";
import { canSee, ROLE_LABELS, type Section } from "@/lib/roles";
import { useSupportCounts } from "@/lib/support";
import { useRegistrationCounts } from "@/lib/registrations";
import { useRecordPageViews } from "@/lib/activity";
import { useMarkStaffAlertRead, useStaffAlerts } from "@/lib/staffAlerts";
import { cn, Logo, ThemeToggle } from "./ui";

interface NavItem {
  to: string;
  section: Section;
  label: string;
  icon: typeof Boxes;
  /** Active only on this exact path, so /support is not lit on /support/callbacks. */
  end?: boolean;
  /** Shows the number waiting on staff: support requests, requirements, registrations or premises photos. */
  badge?: "support" | "rfq" | "registrations" | "photos" | "am";
}

/**
 * NAVIGATION STRUCTURE
 *
 * This rail carried 13 items in two groups ("Workspace" and "Chat moderation")
 * and the Phase-4 sections take it to 20. Twenty flat items is a scroll, and a
 * scrolling nav is one where the thing you want is never where you left it. So
 * the rail is five groups of four or five, collapsible, with the group holding
 * the current route forced open.
 *
 * WHAT DELIBERATELY DID NOT CHANGE: every `to` and every `label`. Routes are
 * bookmarked and labels are muscle memory, so only the grouping is new. Ads and
 * Chats moved out of the old catch-all "Workspace" group into Moderation
 * because that is what they are; nothing about either page moved with them.
 *
 * A group whose items are all hidden by role renders nothing, heading included.
 */
const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    // Help & Support (2026-09-30). First, because a person is waiting on each item here.
    title: "Support",
    items: [
      { to: "/support", section: "support", label: "Inbox", icon: Headset, end: true, badge: "support" },
      { to: "/support/callbacks", section: "support", label: "Callbacks", icon: PhoneCall },
      { to: "/support/fraud", section: "support", label: "Fraud reports", icon: Siren },
      { to: "/support/feedback", section: "support", label: "App feedback", icon: Lightbulb },
      { to: "/support/settings", section: "support-settings", label: "Support settings", icon: Clock },
    ],
  },
  {
    title: "Moderation",
    items: [
      { to: "/requirement-review", section: "rfq-review", label: "Requirements", icon: ClipboardCheck, badge: "rfq" },
      { to: "/products", section: "products", label: "Products", icon: Boxes },
      { to: "/videos", section: "videos", label: "Video Closeups", icon: Clapperboard },
      { to: "/catalogues", section: "catalogues", label: "Catalogues", icon: BookOpen },
      { to: "/premises-photos", section: "premises-photos", label: "Premises photos", icon: Camera, badge: "photos" },
      { to: "/ads", section: "ads", label: "Ads", icon: Megaphone },
      { to: "/chat-review", section: "chat-review", label: "Review queue", icon: ShieldAlert },
      { to: "/review-reports", section: "review-reports", label: "Reported reviews", icon: Flag },
      { to: "/chats", section: "chats", label: "Chats", icon: MessagesSquare },
    ],
  },
  {
    title: "People",
    items: [
      { to: "/vendors", section: "vendors", label: "Vendors", icon: Store },
      { to: "/registrations", section: "registrations", label: "Registrations", icon: BadgeCheck, badge: "registrations" },
      { to: "/accounts", section: "accounts", label: "Accounts", icon: UserCog },
      { to: "/customers", section: "customers", label: "Customers", icon: Users },
      { to: "/geography", section: "geography", label: "Geography", icon: Map },
      { to: "/my-vendors", section: "my-vendors", label: "My vendors", icon: Handshake, badge: "am" },
    ],
  },
  {
    title: "Commerce",
    items: [
      { to: "/subscriptions", section: "subscriptions", label: "Subscriptions", icon: CreditCard },
      { to: "/payments", section: "payments", label: "Payments", icon: Receipt },
      { to: "/discounts", section: "discounts", label: "Discounts", icon: Tags },
      { to: "/billing-details", section: "billing-entity", label: "Billing details", icon: Landmark },
      { to: "/certificates", section: "certificates", label: "Certificates", icon: Award },
    ],
  },
  {
    title: "Insight",
    items: [
      { to: "/leads", section: "leads", label: "Leads", icon: Inbox },
      { to: "/reports", section: "reports", label: "Reports", icon: BarChart3 },
      { to: "/traction", section: "traction", label: "Live Activity", icon: Activity },
      { to: "/trending-searches", section: "search-trends", label: "Trending searches", icon: TrendingUp },
      { to: "/system-health", section: "system-health", label: "System Health", icon: HeartPulse },
    ],
  },
  {
    title: "Settings",
    items: [
      { to: "/content", section: "content", label: "Site content", icon: Palette },
      { to: "/category-pictures", section: "category-images", label: "Category pictures", icon: Images },
      { to: "/new-arrivals-carousel", section: "hero-slides", label: "New Arrivals carousel", icon: GalleryHorizontal },
      { to: "/blogs", section: "blogs", label: "Blog", icon: Newspaper },
      { to: "/chat-keywords", section: "chat-keywords", label: "Keyword blocklist", icon: Ban },
      { to: "/chat-patterns", section: "chat-patterns", label: "Flag patterns", icon: Regex },
      { to: "/moderation-reasons", section: "moderation-reasons", label: "Moderation reasons", icon: ListChecks },
      { to: "/chat-reasons", section: "chat-reasons", label: "Block reasons", icon: ScrollText },
      { to: "/requirement-reasons", section: "rfq-reasons", label: "Requirement reasons", icon: ListChecks },
      { to: "/faqs", section: "faqs", label: "FAQs", icon: CircleHelp },
      { to: "/attributes", section: "attributes", label: "Form questions", icon: ListChecks },
      { to: "/admins", section: "admins", label: "Admins", icon: ShieldCheck },
      { to: "/admin-log", section: "admin-log", label: "Admin Log", icon: History },
      { to: "/feature-flags", section: "feature-flags", label: "Feature switches", icon: ToggleRight },
    ],
  },
];

/** A section's name as the sidebar shows it (AR-L29: the role notice printed the key, "rfq-review"). */
export function sectionLabel(section: Section): string {
  for (const g of NAV_GROUPS) {
    const hit = g.items.find((i) => i.section === section);
    if (hit) return section === "support" ? "Support" : hit.label;
  }
  const words = String(section).replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const COLLAPSE_KEY = "cosora-admin-nav-collapsed";

function readCollapsed(): string[] {
  try {
    const raw = localStorage.getItem(COLLAPSE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function initials(name: string | null, email: string | null): string {
  const source = name?.trim() || email?.split("@")[0] || "";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Shell() {
  const { identity, signOut } = useAdminSession();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<string[]>(readCollapsed);
  const role = identity?.role ?? null;
  // Every page an admin opens is recorded (lib/activity.ts); the staff notice says so.
  useRecordPageViews(role !== null);
  // System alerts addressed to this person (embedding pipeline, billing incidents), until marked read.
  const staffAlerts = useStaffAlerts(identity?.id).data ?? [];
  const markAlertRead = useMarkStaffAlertRead();
  const supportCounts = useSupportCounts(canSee(role, "support"));
  const waiting = supportCounts.data?.awaiting ?? 0;
  const rfqStatus = useRfqReviewStatus(canSee(role, "rfq-review")).data;
  const rfqWaiting = rfqStatus?.pending ?? 0;
  const regCounts = useRegistrationCounts(canSee(role, "registrations") || canSee(role, "premises-photos")).data;
  // Sellers' unread messages and open call requests for the sellers this admin serves (VS-H4).
  const amInbox = useAmInboxStatus(canSee(role, "my-vendors")).data;
  const badgeCount: Record<NonNullable<NavItem["badge"]>, number> = {
    support: waiting,
    rfq: rfqWaiting,
    registrations: (regCounts?.approval ?? 0) + (regCounts?.documents ?? 0),
    photos: regCounts?.photos ?? 0,
    am: (amInbox?.unread ?? 0) + (amInbox?.callbacks ?? 0),
  };

  const groups = useMemo(
    () =>
      NAV_GROUPS.map((g) => ({
        ...g,
        items: g.items.filter((n) => canSee(role, n.section)),
      })).filter((g) => g.items.length > 0),
    [role],
  );

  // The group holding the current route is always expanded, whatever the stored
  // preference says. Collapsing the group you are standing in would hide the
  // one item that tells you where you are.
  const activeGroup = groups.find((g) =>
    g.items.some((i) => location.pathname === i.to || location.pathname.startsWith(`${i.to}/`)),
  )?.title;

  // One request (/support/CS-000123) belongs to the Inbox. The Inbox link is `end` so it
  // isn't lit on the boards and settings, which are its siblings under /support/.
  const onTicket = /^\/support\/(?!(callbacks|fraud|feedback|settings)$)[^/]+$/.test(location.pathname);
  const lit = (to: string, isActive: boolean) => isActive || (to === "/support" && onTicket);

  function toggleGroup(title: string) {
    setCollapsed((prev) => {
      const next = prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title];
      try {
        localStorage.setItem(COLLAPSE_KEY, JSON.stringify(next));
      } catch {
        // Preference is not persisted; the session still honours it.
      }
      return next;
    });
  }

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // The rail scrolls on a short screen; a fade and "More below" say sections are out of sight (AR-L50).
  const railRef = useRef<HTMLElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);
  const measureRail = () => {
    const el = railRef.current;
    if (!el) return;
    const next = el.scrollTop + el.clientHeight < el.scrollHeight - 8;
    setMoreBelow((m) => (m === next ? m : next));
  };
  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    measureRail();
    const ro = new ResizeObserver(measureRail);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [open]);

  // Lock the page behind the drawer and allow Escape to dismiss it.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="min-h-[100dvh] bg-canvas lg:flex">
      {/* Off-canvas backdrop (mobile / tablet only). */}
      {open && (
        <div
          className="fixed inset-0 z-40 animate-fade-in bg-canvas/70 backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      {/* Rail: a slide-in drawer below lg, a sticky column at lg and up. */}
      <aside
        ref={railRef}
        onScroll={measureRail}
        className={cn(
          "warp rail-scroll fixed inset-y-0 left-0 z-50 flex w-[17rem] max-w-[85vw] flex-col overflow-y-auto",
          "border-r border-rail-line bg-rail text-rail-fg shadow-pop transition-transform duration-300 ease-out",
          "lg:sticky lg:top-0 lg:z-auto lg:h-[100dvh] lg:w-64 lg:max-w-none lg:translate-x-0 lg:shadow-none",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-4 py-5">
          <Logo onDark />
          <button
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
            className="grid h-8 w-8 place-items-center rounded-lg text-rail-muted transition-colors hover:bg-white/10 hover:text-rail-fg lg:hidden"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 pb-4">
          {groups.map((group) => {
            const isActiveGroup = group.title === activeGroup;
            const isOpen = isActiveGroup || !collapsed.includes(group.title);
            return (
              <div key={group.title}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.title)}
                  aria-expanded={isOpen}
                  className={cn(
                    "flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-2xs font-semibold uppercase tracking-wider transition-colors",
                    "text-rail-muted hover:bg-white/[0.04] hover:text-rail-fg",
                  )}
                >
                  <ChevronRight
                    size={12}
                    className={cn("shrink-0 transition-transform duration-200", isOpen && "rotate-90")}
                    aria-hidden
                  />
                  {group.title}
                </button>

                {isOpen && (
                  <div className="mt-0.5 space-y-0.5 pb-1.5">
                    {group.items.map(({ to, label, icon: Icon, end, badge }) => (
                      <NavLink
                        key={to}
                        to={to}
                        end={end}
                        className={({ isActive }) =>
                          cn(
                            "group relative flex items-center gap-2.5 rounded-lg py-2 pl-3.5 pr-2.5 text-sm font-medium transition-colors",
                            lit(to, isActive)
                              ? "bg-white/[0.09] text-rail-fg"
                              : "text-rail-muted hover:bg-white/[0.04] hover:text-rail-fg",
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {/* Selvedge: the white ID thread marks the active seam. */}
                            <span
                              className={cn(
                                "absolute left-0 top-1/2 w-[3px] -translate-y-1/2 rounded-sm bg-rail-fg transition-all duration-200",
                                lit(to, isActive) ? "h-5 opacity-100" : "h-0 opacity-0",
                              )}
                              aria-hidden
                            />
                            <Icon size={16} className="shrink-0" />
                            {label}
                            {badge && badgeCount[badge] > 0 && (
                              <span
                                className="ml-auto rounded-md bg-white/[0.12] px-1.5 py-0.5 text-2xs tabular-nums text-rail-fg"
                                aria-label={`${badgeCount[badge]} waiting`}
                              >
                                {badgeCount[badge] > 99 ? "99+" : badgeCount[badge]}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-rail-line p-3">
          <ThemeToggle onRail />
          <div className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5">
            <div
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[0.08] font-display text-xs font-bold text-rail-fg ring-1 ring-white/10"
              aria-hidden
            >
              {initials(identity?.fullName ?? null, identity?.email ?? null)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-rail-fg">
                {identity?.fullName || identity?.email}
              </div>
              <div className="truncate text-2xs text-rail-muted">
                {role ? ROLE_LABELS[role] : "No role assigned"}
              </div>
            </div>
          </div>
          <button
            onClick={() => void signOut()}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rail-muted transition-colors hover:bg-white/[0.04] hover:text-rail-fg"
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
        {moreBelow && (
          <button
            type="button"
            onClick={() => railRef.current?.scrollBy({ top: railRef.current.clientHeight * 0.6, behavior: "smooth" })}
            className="sticky bottom-0 -mt-12 flex h-12 w-full shrink-0 items-end justify-center bg-gradient-to-t from-rail via-rail/90 to-transparent pb-2 text-2xs font-medium text-rail-muted"
          >
            More below ⌄
          </button>
        )}
      </aside>

      {/* Content column: a mobile top bar, then the routed page. */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-surface/85 px-3 py-2.5 backdrop-blur lg:hidden">
          <button
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <Menu size={18} />
          </button>
          <Logo />
          <div className="ml-auto w-24">
            <ThemeToggle />
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          {/* Keyed on the route so each section eases in rather than snapping. */}
          <div key={location.pathname} className="animate-content-in">
            {/* Pages load on demand (App.tsx): a section opened before its file arrived shows this, inside the shell. */}
            {/* Every reviewer sees it on every page until the queue is caught up (AR2-M4): buyers are told review takes
                a few hours on working days, and no email or WhatsApp alert can reach staff yet. */}
            {rfqStatus && rfqStatus.overdue > 0 && location.pathname !== "/requirement-review" && (
              <Notice tone="caution" className="mb-5" title="Requirements are waiting for review">
                {rfqStatus.overdue === 1 ? "1 requirement has" : `${rfqStatus.overdue} requirements have`} waited more
                than {rfqStatus.overdueHours} hours. Buyers are told review takes a few hours on working days, and
                sellers don't see a requirement until it is approved.{" "}
                <Link to="/requirement-review" className="font-medium underline">
                  Review them
                </Link>
              </Notice>
            )}
            {staffAlerts.map((a) => (
              <Notice key={a.id} tone="critical" className="mb-5" title={a.title}>
                {a.body}{" "}
                <span className="text-ink-faint">({new Date(a.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })})</span>{" "}
                {a.kind === "system" && (
                  <Link to="/system-health" className="font-medium underline">
                    System Health
                  </Link>
                )}{" "}
                <button type="button" onClick={() => void markAlertRead(a.id)} className="font-medium underline">
                  Mark as read
                </button>
              </Notice>
            ))}
            {/* A crash or a page file that won't load stays in here, with the sidebar (AR2-M1). */}
            <RouteErrorBoundary variant="page">
              <Suspense fallback={<SkeletonList rows={4} />}>
                <Outlet />
              </Suspense>
            </RouteErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
