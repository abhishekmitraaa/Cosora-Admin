import { lazy, Suspense, useEffect, type ComponentType } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { ConfirmProvider } from "@/components/Confirm";

import { ADMIN_REFUSED_EVENT, AdminSessionProvider, useAdminSession } from "@/hooks/useAdminSession";
import { RequireAdmin, RequireSection } from "@/components/Guard";
import Shell from "@/components/Shell";
import { RouteErrorBoundary } from "@/components/RouteErrorBoundary";
import { SkeletonList } from "@/components/ui";
import { canSee } from "@/lib/roles";

// Pages load on demand (performance audit 2026-11-29): all 45 used to be in the first script, so the sign-in screen
// waited for every section. Admins move between sections constantly, so once the first page is up and the browser
// is idle, every page but Geography is fetched in the background (prefetchPages(), run by <Shell>): after that,
// opening a section is as instant as before. Login and the password page stay in the first script.
const PAGE_LOADERS: Array<() => Promise<unknown>> = [];
function page<T extends ComponentType<object>>(load: () => Promise<{ default: T }>) {
  PAGE_LOADERS.push(load);
  return lazy(load);
}
let prefetched = false;
function prefetchPages() {
  if (prefetched || typeof window === "undefined") return;
  prefetched = true;
  const run = () => {
    // One after another, so the background fetches never compete with each other for the connection.
    PAGE_LOADERS.reduce<Promise<unknown>>((p, load) => p.then(() => load().catch(() => undefined)), Promise.resolve());
  };
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  if (idle) idle(run, { timeout: 4000 });
  else setTimeout(run, 1500);
}
/** Rendered inside the signed-in shell, so only a signed-in admin fetches the pages. */
function PagePrefetch() {
  useEffect(() => prefetchPages(), []);
  return null;
}

import Login from "@/pages/Login";
import ResetPassword from "@/pages/ResetPassword";
const Products = page(() => import("@/pages/Products"));
const Videos = page(() => import("@/pages/Videos"));
const Catalogues = page(() => import("@/pages/Catalogues"));
const PremisesPhotos = page(() => import("@/pages/PremisesPhotos"));
const Registrations = page(() => import("@/pages/Registrations"));
const ReviewReports = page(() => import("@/pages/ReviewReports"));
const Vendors = page(() => import("@/pages/Vendors"));
const VendorDetail = page(() => import("@/pages/VendorDetail"));
const Ads = page(() => import("@/pages/Ads"));
const Subscriptions = page(() => import("@/pages/Subscriptions"));
const Reports = page(() => import("@/pages/Reports"));
const Admins = page(() => import("@/pages/Admins"));
const AdminLog = page(() => import("@/pages/AdminLog"));
const Accounts = page(() => import("@/pages/Accounts"));
const Leads = page(() => import("@/pages/Leads"));
const Chats = page(() => import("@/pages/Chats"));
const ChatThread = page(() => import("@/pages/ChatThread"));
const ChatReview = page(() => import("@/pages/ChatReview"));
const ChatKeywords = page(() => import("@/pages/ChatKeywords"));
const ChatPatterns = page(() => import("@/pages/ChatPatterns"));
const ChatReasons = page(() => import("@/pages/ChatReasons"));
const RfqReview = page(() => import("@/pages/RfqReview"));
const RfqReasons = page(() => import("@/pages/RfqReasons"));
const ModerationReasons = page(() => import("@/pages/ModerationReasons"));
const Faqs = page(() => import("@/pages/Faqs"));
const Attributes = page(() => import("@/pages/Attributes"));
// Phase-4 sections. All of them read the database now: the development-only
// seed they started on (src/lib/devSeed/) was removed in admin completion
// Phase 11 (2026-10-02).
// Geography pulls in maplibre-gl, roughly a third of this app's JavaScript on its own, and three of the six admin
// roles cannot even see the section: it loads only when opened, and is never fetched ahead (below).
const Geography = lazy(() => import("@/pages/Geography"));
const Content = page(() => import("@/pages/Content"));
const CategoryImages = page(() => import("@/pages/CategoryImages"));
const HeroSlides = page(() => import("@/pages/HeroSlides"));
const Blogs = page(() => import("@/pages/Blogs"));
const Payments = page(() => import("@/pages/Payments"));
const Certificates = page(() => import("@/pages/Certificates"));
const Discounts = page(() => import("@/pages/Discounts"));
const Customers = page(() => import("@/pages/Customers"));
const LiveActivity = page(() => import("@/pages/LiveActivity"));
const TrendingSearches = page(() => import("@/pages/TrendingSearches"));
const SystemHealth = page(() => import("@/pages/SystemHealth"));
const Alerts = page(() => import("@/pages/Alerts"));
// Help & Support (2026-09-30): the inbox and its boards, one request, and settings.
const SupportInbox = page(() => import("@/pages/Support"));
const SupportCallbacks = page(() => import("@/pages/Support").then((m) => ({ default: m.SupportCallbacks })));
const SupportFeedback = page(() => import("@/pages/Support").then((m) => ({ default: m.SupportFeedback })));
const SupportFraud = page(() => import("@/pages/Support").then((m) => ({ default: m.SupportFraud })));
const SupportTicket = page(() => import("@/pages/SupportTicket"));
const SupportSettings = page(() => import("@/pages/SupportSettings"));
const FeatureFlags = page(() => import("@/pages/FeatureFlags"));
const MyVendors = page(() => import("@/pages/MyVendors"));
const BillingEntity = page(() => import("@/pages/BillingEntity"));

/** A refused read (42501, "not authorized") usually means the admin's role changed: re-read who they are (AR-M27). */
const refusedEvent = () => window.dispatchEvent(new Event(ADMIN_REFUSED_EVENT));
const isRefusal = (e: unknown) => {
  const m = e instanceof Error ? e.message : String((e as { message?: unknown })?.message ?? "");
  return /not authori[sz]ed|permission denied|requires the .* role|42501/i.test(m);
};
const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
  queryCache: new QueryCache({ onError: (e) => { if (isRefusal(e)) refusedEvent(); } }),
});

/** Send each admin to the first section their role can actually see. */
function Landing() {
  const role = useAdminSession().identity?.role ?? null;
  // Answering support requests is the Support role's day (Help & Support, D-03). Other
  // roles that can read support keep landing where they did.
  if (role === "support") return <Navigate to="/support" replace />;
  const first =
    (
      [
        // Ordered by how much of an admin's day each section is likely to be,
        // so a role lands somewhere useful rather than on the first section
        // that happens to be alphabetically early. Phase-4 sections sit after
        // the established ones for the same reason.
        "rfq-review",
        "products",
        "videos",
        "catalogues",
        "premises-photos",
        "vendors",
        "registrations",
        "ads",
        "subscriptions",
        "accounts",
        "chats",
        "chat-review",
        "review-reports",
        "chat-keywords",
        "chat-patterns",
        "chat-reasons",
        "faqs",
        "attributes",
        "payments",
        "certificates",
        "discounts",
        "customers",
        "geography",
        "content",
        "category-images",
        "hero-slides",
        // An account manager's day is their own vendors. Before "reports", which every
        // role can read, or they would land on Reports.
        "my-vendors",
        // Every role reads its own alerts; only the tech team has nothing above, so it lands here (2026-12-17).
        "alerts",
        "reports",
        "traction",
        "admins",
      ] as const
    ).find((s) => canSee(role, s)) ?? "reports";
  return <Navigate to={SECTION_PATH[first] ?? `/${first}`} replace />;
}

/**
 * Sections whose route is not "/" + the section name. Without these, Landing sent
 * super_admin, manager and product_moderator to /rfq-review, which no route matches:
 * the "*" route sent them back to "/" and the two redirected forever (2026-10-20).
 */
const SECTION_PATH: Partial<Record<string, string>> = {
  "rfq-review": "/requirement-review",
  "category-images": "/category-pictures",
  "hero-slides": "/new-arrivals-carousel",
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AdminSessionProvider>
        <BrowserRouter>
          <ConfirmProvider>
          <Toaster richColors position="top-right" />
          <RouteErrorBoundary variant="app">
          <Routes>
            <Route path="/login" element={<Login />} />
            {/* Invite / recovery links land here. Outside RequireAdmin on purpose —
                see ResetPassword. /set-password is a backward-compatible alias. */}
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/set-password" element={<ResetPassword />} />
            <Route
              element={
                <RequireAdmin>
                  <PagePrefetch />
                  <Shell />
                </RequireAdmin>
              }
            >
              <Route path="/" element={<Landing />} />
              <Route
                path="/products"
                element={
                  <RequireSection section="products">
                    <Products />
                  </RequireSection>
                }
              />
              <Route
                path="/videos"
                element={
                  <RequireSection section="videos">
                    <Videos />
                  </RequireSection>
                }
              />
              <Route
                path="/catalogues"
                element={
                  <RequireSection section="catalogues">
                    <Catalogues />
                  </RequireSection>
                }
              />
              <Route
                path="/vendors"
                element={
                  <RequireSection section="vendors">
                    <Vendors />
                  </RequireSection>
                }
              />
              <Route
                path="/registrations"
                element={
                  <RequireSection section="registrations">
                    <Registrations />
                  </RequireSection>
                }
              />
              <Route
                path="/premises-photos"
                element={
                  <RequireSection section="premises-photos">
                    <PremisesPhotos />
                  </RequireSection>
                }
              />
              <Route
                path="/vendors/:id"
                element={
                  <RequireSection section="vendors">
                    <VendorDetail />
                  </RequireSection>
                }
              />
              <Route
                path="/ads"
                element={
                  <RequireSection section="ads">
                    <Ads />
                  </RequireSection>
                }
              />
              <Route
                path="/subscriptions"
                element={
                  <RequireSection section="subscriptions">
                    <Subscriptions />
                  </RequireSection>
                }
              />
              <Route
                path="/accounts"
                element={
                  <RequireSection section="accounts">
                    <Accounts />
                  </RequireSection>
                }
              />
              <Route
                path="/chats"
                element={
                  <RequireSection section="chats">
                    <Chats />
                  </RequireSection>
                }
              />
              <Route
                path="/chats/:id"
                element={
                  <RequireSection section="chats">
                    <ChatThread />
                  </RequireSection>
                }
              />
              <Route
                path="/review-reports"
                element={
                  <RequireSection section="review-reports">
                    <ReviewReports />
                  </RequireSection>
                }
              />
              <Route
                path="/chat-review"
                element={
                  <RequireSection section="chat-review">
                    <ChatReview />
                  </RequireSection>
                }
              />
              <Route
                path="/chat-keywords"
                element={
                  <RequireSection section="chat-keywords">
                    <ChatKeywords />
                  </RequireSection>
                }
              />
              <Route
                path="/chat-patterns"
                element={
                  <RequireSection section="chat-patterns">
                    <ChatPatterns />
                  </RequireSection>
                }
              />
              <Route
                path="/moderation-reasons"
                element={
                  <RequireSection section="moderation-reasons">
                    <ModerationReasons />
                  </RequireSection>
                }
              />
              <Route
                path="/chat-reasons"
                element={
                  <RequireSection section="chat-reasons">
                    <ChatReasons />
                  </RequireSection>
                }
              />
              <Route
                path="/requirement-review"
                element={
                  <RequireSection section="rfq-review">
                    <RfqReview />
                  </RequireSection>
                }
              />
              <Route
                path="/requirement-reasons"
                element={
                  <RequireSection section="rfq-reasons">
                    <RfqReasons />
                  </RequireSection>
                }
              />
              <Route
                path="/faqs"
                element={
                  <RequireSection section="faqs">
                    <Faqs />
                  </RequireSection>
                }
              />
              <Route
                path="/attributes"
                element={
                  <RequireSection section="attributes">
                    <Attributes />
                  </RequireSection>
                }
              />
              {/* ── Phase-4 sections ──────────────────────────────────
                  Same RequireSection guard as every established route, keyed to
                  the sections added to roles.ts. The five dev-seed screens are
                  routed and gated NOW so Phase 2 only has to swap their data
                  source; the guard, the route and the nav entry are already in
                  place. */}
              <Route
                path="/geography"
                element={
                  <RequireSection section="geography">
                    {/* Shaped like the map it is about to replace, so the page
                        does not jump when the chunk lands. */}
                    <Suspense fallback={<SkeletonList rows={1} height="h-[28rem]" />}>
                      <Geography />
                    </Suspense>
                  </RequireSection>
                }
              />
              <Route
                path="/content"
                element={
                  <RequireSection section="content">
                    <Content />
                  </RequireSection>
                }
              />
              <Route
                path="/category-pictures"
                element={
                  <RequireSection section="category-images">
                    <CategoryImages />
                  </RequireSection>
                }
              />
              <Route
                path="/new-arrivals-carousel"
                element={
                  <RequireSection section="hero-slides">
                    <HeroSlides />
                  </RequireSection>
                }
              />
              <Route
                path="/blogs"
                element={
                  <RequireSection section="blogs">
                    <Blogs />
                  </RequireSection>
                }
              />
              <Route
                path="/payments"
                element={
                  <RequireSection section="payments">
                    <Payments />
                  </RequireSection>
                }
              />
              <Route
                path="/certificates"
                element={
                  <RequireSection section="certificates">
                    <Certificates />
                  </RequireSection>
                }
              />
              <Route
                path="/discounts"
                element={
                  <RequireSection section="discounts">
                    <Discounts />
                  </RequireSection>
                }
              />
              <Route
                path="/customers"
                element={
                  <RequireSection section="customers">
                    <Customers />
                  </RequireSection>
                }
              />
              <Route
                path="/leads"
                element={
                  <RequireSection section="leads">
                    <Leads />
                  </RequireSection>
                }
              />
              <Route
                path="/traction"
                element={
                  <RequireSection section="traction">
                    <LiveActivity />
                  </RequireSection>
                }
              />
              <Route
                path="/trending-searches"
                element={
                  <RequireSection section="search-trends">
                    <TrendingSearches />
                  </RequireSection>
                }
              />
              <Route
                path="/alerts"
                element={
                  <RequireSection section="alerts">
                    <Alerts />
                  </RequireSection>
                }
              />
              <Route
                path="/system-health"
                element={
                  <RequireSection section="system-health">
                    <SystemHealth />
                  </RequireSection>
                }
              />
              <Route
                path="/reports"
                element={
                  <RequireSection section="reports">
                    <Reports />
                  </RequireSection>
                }
              />
              <Route
                path="/admins"
                element={
                  <RequireSection section="admins">
                    <Admins />
                  </RequireSection>
                }
              />
              <Route
                path="/admin-log"
                element={
                  <RequireSection section="admin-log">
                    <AdminLog />
                  </RequireSection>
                }
              />
              <Route
                path="/support"
                element={
                  <RequireSection section="support">
                    <SupportInbox />
                  </RequireSection>
                }
              />
              <Route
                path="/support/callbacks"
                element={
                  <RequireSection section="support">
                    <SupportCallbacks />
                  </RequireSection>
                }
              />
              <Route
                path="/support/fraud"
                element={
                  <RequireSection section="support">
                    <SupportFraud />
                  </RequireSection>
                }
              />
              <Route
                path="/support/feedback"
                element={
                  <RequireSection section="support">
                    <SupportFeedback />
                  </RequireSection>
                }
              />
              <Route
                path="/support/settings"
                element={
                  <RequireSection section="support-settings">
                    <SupportSettings />
                  </RequireSection>
                }
              />
              <Route
                path="/support/:ticketNo"
                element={
                  <RequireSection section="support">
                    <SupportTicket />
                  </RequireSection>
                }
              />
              <Route
                path="/feature-flags"
                element={
                  <RequireSection section="feature-flags">
                    <FeatureFlags />
                  </RequireSection>
                }
              />
              <Route
                path="/my-vendors"
                element={
                  <RequireSection section="my-vendors">
                    <MyVendors />
                  </RequireSection>
                }
              />
              <Route
                path="/billing-details"
                element={
                  <RequireSection section="billing-entity">
                    <BillingEntity />
                  </RequireSection>
                }
              />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </RouteErrorBoundary>
          </ConfirmProvider>
        </BrowserRouter>
      </AdminSessionProvider>
    </QueryClientProvider>
  );
}
