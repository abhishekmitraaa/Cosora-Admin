import { useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { canWrite, readOnlyReason } from "@/lib/roles";
import { useRole } from "@/hooks/useAdminSession";
import { fetchVendorsByIds, type VendorSummary } from "@/lib/vendors";
import { reasonLabel, useAdReasonCodes } from "@/lib/adReasons";
import {
  Attr, AttrGrid, Badge, Button, Card, Empty, ErrorNote, Field, Modal, Notice, ReadOnlyBanner, Select, SkeletonList, Stat, StatusBadge, Tabs, Textarea, Explainer } from "./ui";
import { useUrlState } from "@/hooks/useUrlState";
import { afterCursor, mergeQueuePages, nextCursor, QUEUE_PAGE, type QueueCursor } from "@/lib/queuePaging";
import { LoadMore } from "@/components/LoadMore";

/**
 * Phase 4 — the ad-campaign review surface.
 *
 * This is the half of the system that did not exist. Ads.tsx was a POST-publish
 * takedown tool and said so in its own banner ("No pre-publish gate. Ads still
 * auto-publish on payment"). They now do not: the payment path lands a campaign
 * on `pending_review` and it reaches no buyer until someone here approves it.
 *
 * Every action calls a SECURITY DEFINER RPC that checks authorization inside
 * itself and RAISES on refusal. That is not a style preference — a bare
 * client-side UPDATE that RLS denies matches zero rows and PostgREST reports
 * SUCCESS, so a moderator would be told "Campaign rejected" while it kept
 * serving. `assertWrote` exists in this codebase for exactly that failure mode;
 * with the RPCs it is unnecessary, because refusal arrives as a thrown error.
 */

type QueueTab = "pending_review" | "changes_requested" | "scheduled" | "suspended";

const TABS: { id: QueueTab; label: string }[] = [
  { id: "pending_review", label: "Waiting for review" },
  { id: "changes_requested", label: "Changes requested" },
  { id: "scheduled", label: "Scheduled" },
  { id: "suspended", label: "Suspended" },
];

/**
 * Canonical reason codes. A fixed vocabulary rather than free text, because
 * Phase 8.3 reports a rejection-reason breakdown off ad_review_log and two
 * moderators typing "misleading" and "Misleading claims" would split one
 * reason into two rows. The note carries the detail.
 */
// The codes themselves live in admin.ad_reason_codes (admin completion, Phase 3a),
// read through useAdReasonCodes(). The database refuses a code that isn't listed.

interface QueueAd {
  id: string;
  title: string;
  placement: string | null;
  status: string;
  daily_budget: number | null;
  impressions: number;
  clicks: number;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  vendor_id: string;
  product_id: string | null;
  image_url: string | null;
  target_categories: unknown;
  target_cities: unknown;
  // Subscriptions P5: the states an ad reaches (india_states codes) and, on VIP, countries.
  target_states: string[] | null;
  target_countries: string[] | null;
  moderation_reason: string | null;
  moderated_at: string | null;
}

interface LogRow {
  id: string;
  ad_id: string;
  decision: string;
  reason_code: string | null;
  note: string | null;
  previous_status: string | null;
  new_status: string | null;
  created_at: string;
}

interface ReviewMetrics {
  window_days: number;
  queue_depth: Record<string, number>;
  oldest_waiting_hours: number | null;
  decisions: number;
  avg_hours_to_decision: number | null;
  decision_breakdown: Record<string, number>;
  rejection_reasons: Record<string, number>;
  fraud_flagged: number;
}

type ActionKind = "reject" | "changes" | "suspend";

const ACTION_COPY: Record<ActionKind, { title: string; confirm: string; blurb: string }> = {
  reject: {
    title: "Reject campaign",
    confirm: "Reject campaign",
    blurb: "The campaign will not run. The vendor is notified and cannot reactivate it themselves.",
  },
  changes: {
    title: "Request changes",
    confirm: "Request changes",
    blurb: "The vendor can edit the campaign and resubmit it for review. Say what needs to change.",
  },
  suspend: {
    title: "Suspend campaign",
    confirm: "Suspend campaign",
    blurb:
      "Stops serving immediately and marks the campaign as under investigation. Use this for a policy breach or suspected invalid traffic — not for a routine pause.",
  },
};

/** "5.2 h" under two days, then whole days ("55 days"), never "1331.2h" (AR2-L4). */
function waitLabel(hours: number): string {
  if (hours < 48) return `${Math.round(hours * 10) / 10} h`;
  const days = Math.floor(hours / 24);
  return `${days} days`;
}

export default function AdReviewQueue() {
  const role = useRole();
  const qc = useQueryClient();
  const writable = canWrite(role, "ads");
  const [tab, setTab] = useUrlState<QueueTab>("queue", "pending_review", TABS.map((t) => t.id));
  const [action, setAction] = useState<{ ad: QueueAd; kind: ActionKind } | null>(null);
  const [reasonCode, setReasonCode] = useState("");
  const [note, setNote] = useState("");
  const reasons = useAdReasonCodes();
  // A change request must say what to change: request_ad_changes() refuses one
  // without a note (Phase 1c). Reject and suspend take the code's label if the
  // note is empty.
  const noteRequired = action?.kind === "changes";

  const queue = useInfiniteQuery({
    queryKey: ["ad-review", tab],
    initialPageParam: null as QueueCursor,
    queryFn: async ({ pageParam }) => {
      let q = supabase
        .from("advertisements")
        .select(
          `id, title, placement, status, daily_budget, impressions, clicks, starts_at, ends_at,
           created_at, vendor_id, product_id, image_url, target_categories, target_cities,
           target_states, target_countries,
           moderation_reason, moderated_at`,
        )
        .eq("status", tab);
      // Oldest first. A review queue ordered newest-first starves the
      // campaign that has been waiting longest, which is the one the vendor
      // has already paid for and is most likely to complain about.
      // 50 at a time (AR-M23: the queue stopped silently at 1,000).
      if (pageParam) q = q.or(afterCursor(pageParam, "oldest"));
      const { data, error } = await q
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(QUEUE_PAGE);
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as QueueAd[];
      const vendors = await fetchVendorsByIds(rows.map((r) => r.vendor_id));
      return { rows, vendors, edits: new Map<string, never>(), next: nextCursor(rows) };
    },
    getNextPageParam: (last) => last.next,
  });

  /**
   * Phase 8.3 — queue depth, time to decision, rejection-reason breakdown and
   * the invalid-traffic flag count, in one aggregate off ad_review_log.
   * Deliberately computed in the database: counting statuses client-side would
   * mean fetching every campaign row just to bucket it.
   */
  // ad_review_metrics is for super_admin and ads_moderator; support reads the queue but not the
  // figures, so it doesn't ask (it was a 403 on every visit; subscriptions sweep, 2026-10-09).
  const metrics = useQuery({
    queryKey: ["ad-review", "metrics"],
    enabled: role === "super_admin" || role === "ads_moderator",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ad_review_metrics", { p_days: 30 });
      if (error) throw new Error(error.message);
      return data as unknown as ReviewMetrics;
    },
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["ad-review"] });
    void qc.invalidateQueries({ queryKey: ["ads"] });
  };

  // A full place gives the campaign a later start (buyer repo 20261218110000, switch ad_place_cap). The seller was shown a
  // date before paying; when approving now would start it more than 3 days after that, the reviewer is asked first, so
  // the seller can be offered a refund. Asked on the click, not per card. If it can't be read, approval goes ahead:
  // the database decides the start either way, and the seller is told it.
  const [late, setLate] = useState<{ ad: QueueAd; starts: string; told: string | null } | null>(null);
  const checkStart = useMutation({
    mutationFn: async (ad: QueueAd) => {
      const { data } = await supabase.rpc("admin_ad_start", { p_ad: ad.id });
      return { ad, start: data?.[0] ?? null };
    },
    onSuccess: ({ ad, start }) => {
      const expected = Math.max(Date.now(), start?.told ? new Date(start.told).getTime() : 0);
      if (start?.starts_at && new Date(start.starts_at).getTime() - expected > 3 * 86_400_000) {
        setLate({ ad, starts: start.starts_at, told: start.told });
      } else approve.mutate(ad.id);
    },
    onError: (_e, ad) => approve.mutate(ad.id),
  });

  const approve = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.rpc("approve_ad_campaign", { p_ad_id: id });
      if (error) throw new Error(error.message);
      return (data as string | null) ?? "active";
    },
    onSuccess: (landed) => {
      // approve_ad_campaign returns where it actually landed. A campaign whose
      // starts_at is in the future becomes 'scheduled', not 'active', and
      // saying "now live" there would be a lie the vendor could check.
      toast.success(landed === "scheduled" ? "Approved — scheduled to start" : "Approved — now live");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const decide = useMutation({
    mutationFn: async ({ id, kind, code, text }: { id: string; kind: ActionKind; code: string; text: string }) => {
      const fn =
        kind === "reject" ? "reject_ad_campaign" : kind === "changes" ? "request_ad_changes" : "suspend_ad_campaign";
      const { error } = await supabase.rpc(fn, {
        p_ad_id: id,
        p_reason_code: code,
        p_note: text.trim() || undefined,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: (_d, v) => {
      toast.success(
        v.kind === "reject" ? "Campaign rejected" : v.kind === "changes" ? "Changes requested" : "Campaign suspended",
      );
      setAction(null);
      setReasonCode("");
      setNote("");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openAction = (ad: QueueAd, kind: ActionKind) => {
    setAction({ ad, kind });
    setReasonCode("");
    setNote("");
  };

  if (queue.isLoading) return <SkeletonList rows={3} height="h-44" />;
  if (queue.error) return <ErrorNote message={(queue.error as Error).message} />;

  const { rows, vendors } = mergeQueuePages(queue.data?.pages ?? []);
  const m = metrics.data;
  const counts = m?.queue_depth ?? {};
  const rejections = Object.entries(m?.rejection_reasons ?? {}).sort((a, b) => b[1] - a[1]);

  return (
    <>
      {!writable && <ReadOnlyBanner reason={readOnlyReason(role, "ads")} />}

      <Explainer className="mb-4">
        <span className="font-semibold text-ink">Payment is not approval.</span> A paid campaign waits here and is
        shown to nobody until it is approved. One approved before its start date is scheduled and starts by itself on
        the day. Every decision is kept in the campaign's history and can't be edited or deleted.
      </Explainer>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          label="Waiting for review"
          value={String(counts.pending_review ?? 0)}
          // The oldest wait, not the average: an average hides the one campaign
          // that has been sitting for three days behind twenty fresh ones.
          sub={
            m?.oldest_waiting_hours != null ? `oldest waiting ${waitLabel(Number(m.oldest_waiting_hours))}` : undefined
          }
        />
        <Stat label="Changes requested" value={String(counts.changes_requested ?? 0)} />
        <Stat label="Scheduled" value={String(counts.scheduled ?? 0)} />
        <Stat
          label="Avg time to decision"
          value={m?.avg_hours_to_decision != null ? `${m.avg_hours_to_decision}h` : "—"}
          sub={m ? `${m.decisions} decision(s) in ${m.window_days}d` : undefined}
        />
      </div>

      {(rejections.length > 0 || (m?.fraud_flagged ?? 0) > 0) && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
          {rejections.length > 0 && (
            <>
              <span className="font-semibold text-ink">Rejections ({m?.window_days}d):</span>
              {rejections.map(([code, n]) => (
                <Badge key={code} tone="neutral">
                  {code.replace(/_/g, " ")} · {n}
                </Badge>
              ))}
            </>
          )}
          {(m?.fraud_flagged ?? 0) > 0 && (
            <Badge tone="critical">{m?.fraud_flagged} campaign(s) flagged for invalid traffic</Badge>
          )}
        </div>
      )}

      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      {rows.length === 0 ? (
        <Empty>
          {tab === "pending_review"
            ? "Nothing waiting for review."
            : `No ${TABS.find((t) => t.id === tab)?.label.toLowerCase()} campaigns.`}
        </Empty>
      ) : (
        <div className="space-y-3">
          {rows.map((a) => (
            <ReviewCard
              key={a.id}
              ad={a}
              vendor={vendors.get(a.vendor_id)}
              writable={writable}
              busy={approve.isPending || decide.isPending || checkStart.isPending}
              onApprove={() => checkStart.mutate(a)}
              onAct={(kind) => openAction(a, kind)}
            />
          ))}
          <LoadMore query={queue} />
        </div>
      )}

      <Modal open={late !== null} title="This place is full for now" onClose={() => setLate(null)}>
        {late && (
          <>
            <p className="text-sm text-ink-muted">
              Approved now, "{late.ad.title}" would start on{" "}
              <span className="font-medium text-ink">{format(new Date(late.starts), "d MMM yyyy")}</span>.{" "}
              {late.told
                ? <>Before paying, the seller was told around {format(new Date(late.told), "d MMM yyyy")}.</>
                : <>Before paying, the seller wasn't told it would have to wait.</>}{" "}
              It still gets all its days. If that is too late for the seller, offer a refund instead.
            </p>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Button onClick={() => setLate(null)}>Not yet</Button>
              <Button variant="primary" onClick={() => { approve.mutate(late.ad.id); setLate(null); }}>
                Approve, starting {format(new Date(late.starts), "d MMM")}
              </Button>
            </div>
          </>
        )}
      </Modal>

      <Modal
        open={action !== null}
        title={action ? `${ACTION_COPY[action.kind].title} — "${action.ad.title}"` : ""}
        onClose={() => setAction(null)}
      >
        {action && (
          <>
            <p className="mb-3 text-sm text-ink-muted">{ACTION_COPY[action.kind].blurb}</p>
            <Field
              label="Reason"
              htmlFor="ad-reason-code"
              hint="A fixed code, not free text — the rejection-reason breakdown counts these, and two spellings of the same reason would split it in two."
            >
              <Select
                id="ad-reason-code"
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value)}
                autoFocus
              >
                <option value="">Select a reason…</option>
                {(reasons.data ?? []).map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Note to the vendor"
              htmlFor="ad-reason-note"
              hint={
                noteRequired
                  ? "Required: this is what the vendor reads. Say what to change."
                  : "Optional. This is what the vendor reads; without it they see the reason's label."
              }
            >
              <Textarea
                id="ad-reason-note"
                rows={4}
                value={note}
                placeholder="What needs to change, specifically?"
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
            <div className="mt-4 flex justify-end gap-2">
              <Button onClick={() => setAction(null)}>Cancel</Button>
              <Button
                variant="danger"
                disabled={!reasonCode || (noteRequired && !note.trim()) || decide.isPending}
                onClick={() =>
                  decide.mutate({ id: action.ad.id, kind: action.kind, code: reasonCode, text: note })
                }
              >
                {decide.isPending ? "Working…" : ACTION_COPY[action.kind].confirm}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

function jsonList(v: unknown): string | null {
  if (!Array.isArray(v) || v.length === 0) return null;
  return v.map(String).join(", ");
}

function ReviewCard({
  ad: a,
  vendor,
  writable,
  busy,
  onApprove,
  onAct,
}: {
  ad: QueueAd;
  vendor: VendorSummary | undefined;
  writable: boolean;
  busy: boolean;
  onApprove: () => void;
  onAct: (kind: ActionKind) => void;
}) {
  const [open, setOpen] = useState(false);
  const startsFuture = a.starts_at ? new Date(a.starts_at).getTime() > Date.now() : false;
  // Paid days start when the campaign is approved (buyer migration 20261116110300): approve_ad_campaign() moves a
  // window that has already begun to start then, keeping its length. So a campaign in review has a length, not
  // dates, and its old end date can't have "passed". One booked to start later keeps its dates.
  const inReview = a.status === "pending_review" || a.status === "changes_requested";
  const runsFromApproval = inReview && !startsFuture;
  const bookedDays = a.starts_at && a.ends_at
    ? Math.max(1, Math.round((new Date(a.ends_at).getTime() - new Date(a.starts_at).getTime()) / 86_400_000))
    : null;
  const alreadyEnded = !runsFromApproval && (a.ends_at ? new Date(a.ends_at).getTime() <= Date.now() : false);
  const cities = jsonList(a.target_cities);
  const states = jsonList(a.target_states);
  const countries = jsonList(a.target_countries);

  return (
    <Card className="transition-shadow hover:shadow-card-hover">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-[260px] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-section font-bold text-ink">{a.title}</h3>
            <StatusBadge status={a.status} />
            {startsFuture && <Badge tone="info">starts later</Badge>}
            {alreadyEnded && <Badge tone="critical">already ended</Badge>}
            {vendor?.account_status === "suspended" && <Badge tone="critical">vendor suspended</Badge>}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
            <span className="font-medium text-ink">{vendor?.brand_name ?? "Unknown vendor"}</span>
            {vendor?.city && <span>{vendor.city}</span>}
          </div>

          {alreadyEnded && (
            <Notice tone="caution" className="mt-2.5 text-xs">
              This campaign's end date has already passed, so approving it would publish nothing.
              Approval is refused by the database for this reason — reject it or ask the vendor to
              reschedule.
            </Notice>
          )}

          {a.moderation_reason && (
            <Notice tone="info" className="mt-2.5 text-xs">
              <span className="font-semibold">Last decision.</span> {a.moderation_reason}
              {a.moderated_at && (
                <span className="opacity-80"> ({format(new Date(a.moderated_at), "d MMM yyyy, HH:mm")})</span>
              )}
            </Notice>
          )}

          <button
            onClick={() => setOpen((o) => !o)}
            className="mt-2.5 text-xs font-medium text-ink-muted underline underline-offset-2 hover:text-ink"
          >
            {open ? "Hide creative, targeting and history" : "Show creative, targeting and history"}
          </button>

          {open && (
            <div className="mt-3 space-y-3">
              {a.image_url && (
                <img
                  src={a.image_url}
                  alt={`Creative for ${a.title}`}
                  className="max-h-48 rounded-lg border border-line object-contain"
                />
              )}
              <AttrGrid cols={3}>
                <Attr label="Ad types" value={a.placement} />
                <Attr label="Daily budget" value={a.daily_budget != null ? `₹${a.daily_budget}` : null} />
                <Attr label="Promoted product" value={a.product_id ? "Linked" : "None"} />
                {runsFromApproval ? (
                  <Attr label="Runs for" value={bookedDays ? `${bookedDays} day${bookedDays === 1 ? "" : "s"} from approval` : null} />
                ) : (
                  <>
                    <Attr label="Starts" value={a.starts_at ? format(new Date(a.starts_at), "d MMM yyyy") : null} />
                    <Attr label="Ends" value={a.ends_at ? format(new Date(a.ends_at), "d MMM yyyy") : null} />
                  </>
                )}
                <Attr label="Target states" value={states ?? (cities ? null : "All of India")} />
                <Attr label="Countries outside India" value={countries} />
                <Attr label="Target cities" value={cities} />
              </AttrGrid>
              {states && (
                <p className="text-2xs text-ink-faint">
                  Buyers known to be in another state don't see this campaign; buyers whose state Cosora doesn't
                  know still can. The vendor's plan decided how many states it may reach.
                </p>
              )}
              {cities && (
                <p className="text-2xs text-ink-faint">
                  City targeting is enforced and fails closed: a buyer whose city Cosora does not know
                  will not see this campaign.
                </p>
              )}
              <DecisionHistory adId={a.id} />
            </div>
          )}
        </div>

        <div className="flex w-full flex-col gap-1.5 sm:w-44">
          {a.status === "pending_review" && (
            <>
              <Button variant="primary" disabled={!writable || busy || alreadyEnded} onClick={onApprove}>
                {startsFuture ? "Approve & schedule" : "Approve"}
              </Button>
              <Button disabled={!writable || busy} onClick={() => onAct("changes")}>
                Request changes
              </Button>
              <Button variant="danger" disabled={!writable || busy} onClick={() => onAct("reject")}>
                Reject
              </Button>
            </>
          )}
          {(a.status === "scheduled" || a.status === "changes_requested") && (
            <Button variant="danger" disabled={!writable || busy} onClick={() => onAct("reject")}>
              Reject
            </Button>
          )}
          {a.status !== "suspended" && (
            <Button variant="danger" disabled={!writable || busy} onClick={() => onAct("suspend")}>
              Suspend
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

/** Append-only decision history. Read-only by construction: ad_review_log has no
 *  UPDATE or DELETE grant, so there is nothing to edit here even for a super admin.
 *  Read through admin_ad_review_log_list (admin-schema separation, Phase 3b). */
function DecisionHistory({ adId }: { adId: string }) {
  const reasons = useAdReasonCodes();
  const log = useQuery({
    queryKey: ["ad-review-log", adId],
    queryFn: async () => {
      // Newest first.
      const { data, error } = await supabase.rpc("admin_ad_review_log_list", { p_ad_id: adId });
      if (error) throw new Error(error.message);
      return (data ?? []) as LogRow[];
    },
  });

  if (log.isLoading) return <p className="text-xs text-ink-faint">Loading history…</p>;
  if (log.error) return <ErrorNote message={(log.error as Error).message} />;
  const rows = log.data ?? [];
  if (rows.length === 0) return <p className="text-xs text-ink-faint">No decisions recorded yet.</p>;

  return (
    <div className="rounded-lg border border-line">
      <p className="border-b border-line px-3 py-2 text-2xs font-semibold uppercase tracking-wide text-ink-faint">
        Decision history
      </p>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.id} className="px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={r.decision} dot={false} />
              <span className="text-ink-muted">
                {r.previous_status ?? "—"} → {r.new_status ?? "—"}
              </span>
              <span className="ml-auto text-ink-faint">
                {format(new Date(r.created_at), "d MMM yyyy, HH:mm")}
              </span>
            </div>
            {(r.reason_code || r.note) && (
              <p className="mt-1 text-ink-muted">
                {r.reason_code && (
                  <span title={r.reason_code}>{reasonLabel(reasons.data, r.reason_code)}</span>
                )}
                {r.reason_code && r.note && " — "}
                {r.note}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
