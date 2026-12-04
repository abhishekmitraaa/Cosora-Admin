import { useQuery } from "@tanstack/react-query";
import { CalendarRange, IndianRupee, MousePointerClick, Eye } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  attentionFlag,
  ctr,
  formatCtr,
  inr,
  istDayLabel,
  istMonthLabel,
  schedule,
  FLAG_MIN_IMPRESSIONS,
} from "@/lib/adsAnalytics";
import {
  Badge,
  Card,
  Empty,
  ErrorNote,
  Meter,
  Note,
  Panel,
  ROW_HOVER,
  SkeletonList,
  Stack,
  Stat,
  Table,
} from "@/components/ui";

/** What admin_ads_monitoring() returns (buyer repo migration 20261205120000; review AR2-M3). */
interface Monitoring {
  booked_today_rupees: number;
  booked_month_rupees: number;
  impressions: number;
  clicks: number;
  active_campaigns: number;
  leaderboard_total: number;
  leaderboard: {
    vendor_id: string; brand_name: string | null; city: string | null; campaigns: number; active_campaigns: number;
    impressions: number; clicks: number; flagged: number;
  }[];
  running_total: number;
  running: {
    id: string; title: string; placement: string | null; brand_name: string | null; daily_budget: number | null;
    starts_at: string; ends_at: string;
  }[];
  flagged_total: number;
  flagged: { id: string; title: string; status: string; brand_name: string | null; impressions: number; clicks: number }[];
}

/** "Showing the first 100 of 340" under a list the database cut short. */
function Partial({ shown, total }: { shown: number; total: number }) {
  if (total <= shown) return null;
  return (
    <p className="mt-2 text-2xs text-ink-faint">
      Showing the first {shown.toLocaleString("en-IN")} of {total.toLocaleString("en-IN")}.
    </p>
  );
}

/**
 * B1 - AGGREGATE ADS DASHBOARD. Real rows, no schema change, no seed.
 *
 * The figures are counted by admin_ads_monitoring() (buyer repo migration
 * 20261205120000, review AR2-M3); src/lib/adsAnalytics.ts carries the display
 * helpers and the long note on what this schema can and cannot support. The two
 * honesty points that shape the whole layout:
 *
 *   - There is no running spend. Cosora ads are prepaid at a flat rate per
 *     placement per day, so the money figure here is REVENUE BOOKED (paid
 *     `ad_orders`, converted from paise) and the bars are a SCHEDULE burn-down
 *     of a campaign that is already paid for. Both are labelled as such.
 *   - There is no conversions column anywhere in the database, so the
 *     attention flags report zero-click and very-low-CTR delivery instead, and
 *     say plainly that they are not conversion metrics.
 *
 * Read-only by construction: this component has no mutation. It inherits the
 * `ads` section's role gate from the page that mounts it.
 */
export default function AdsMonitoring() {
  // Counted in the database (AR2-M3): the tab used to download every campaign and every paid order and add them up
  // here, which grew with every campaign ever run.
  const data = useQuery({
    queryKey: ["ads-monitoring"],
    queryFn: async (): Promise<Monitoring> => {
      const { data: m, error } = await supabase.rpc("admin_ads_monitoring" as never);
      if (error) throw new Error((error as { message: string }).message);
      return m as unknown as Monitoring;
    },
  });

  if (data.isLoading) return <SkeletonList rows={4} height="h-28" />;
  if (data.error) return <ErrorNote message={(data.error as Error).message} />;

  const m = data.data!;
  const now = new Date();
  const impressions = Number(m.impressions);
  const clicks = Number(m.clicks);
  const platformCtr = ctr(clicks, impressions);
  const leaderboard = m.leaderboard.map((v) => ({ ...v, ctr: ctr(Number(v.clicks), Number(v.impressions)) }));
  const flagged = m.flagged.map((ad) => ({ ad, ...attentionFlag({ impressions: Number(ad.impressions), clicks: Number(ad.clicks) }) }));
  // Live campaigns with dates, the least-run first (the database's order), so the ones with the most run left to
  // deliver are what an ops person sees before scrolling.
  const running = m.running.map((ad) => ({ ad, sched: schedule(ad, now.getTime()) }));

  return (
    <Stack>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          icon={<IndianRupee size={18} />}
          label="Booked today"
          value={inr(Number(m.booked_today_rupees))}
          sub={`${istDayLabel(now)} · live money, India time`}
        />
        <Stat
          icon={<CalendarRange size={18} />}
          label="Booked this month"
          value={inr(Number(m.booked_month_rupees))}
          sub={`${istMonthLabel(now)} · live money`}
        />
        <Stat
          icon={<Eye size={18} />}
          label="Impressions, all time"
          value={impressions.toLocaleString("en-IN")}
          sub={`${m.active_campaigns} campaign${m.active_campaigns === 1 ? "" : "s"} active now`}
        />
        <Stat
          icon={<MousePointerClick size={18} />}
          label="Platform click-through"
          value={formatCtr(platformCtr)}
          sub={`${clicks.toLocaleString("en-IN")} clicks`}
        />
      </div>

      {/*
        The single most important sentence on this screen. Without it, "Booked
        today" reads as delivery spend and the bars below read as a budget being
        consumed, and neither is what the schema says.
      */}
      <Note>
        <span className="font-semibold text-ink">These are not delivery costs.</span> Cosora ads are
        prepaid at a flat rate per placement per day, computed server-side by{" "}
        <span className="font-mono text-2xs">razorpay-create-order</span>. There is no CPM, no CPC and
        no running spend meter anywhere in the database, so the money above is{" "}
        <span className="font-medium text-ink">revenue booked</span> from paid{" "}
        <span className="font-mono text-2xs">ad_orders</span> in that window, and the bars below are a{" "}
        <span className="font-medium text-ink">schedule burn-down</span> of money that already moved.
        An impression costs the vendor nothing.
      </Note>

      <Panel
        title="Vendor click-through leaderboard"
        description="Every campaign a vendor has ever run, pooled. Vendors whose ads have never been served sort last rather than as a zero rate: unmeasured and ignored are different problems."
      >
        {leaderboard.length === 0 ? (
          <Empty>No campaigns exist yet.</Empty>
        ) : (
          <Table head={["Vendor", "Campaigns", "Impressions", "Clicks", "CTR", "Needs a look"]}>
            {leaderboard.map((v) => {
              return (
                <tr key={v.vendor_id} className={ROW_HOVER}>
                  <td className="px-3 py-2">
                    <span className="font-medium text-ink">
                      {v.brand_name ?? "Unknown vendor"}
                    </span>
                    {v.city && (
                      <span className="block text-2xs text-ink-faint">{v.city}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 tabular-nums text-ink-muted">
                    {v.campaigns}
                    {v.active_campaigns > 0 && (
                      <span className="text-2xs text-ink-faint"> ({v.active_campaigns} active)</span>
                    )}
                  </td>
                  <td className="px-3 py-2 tabular-nums text-ink-muted">
                    {Number(v.impressions).toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-2 tabular-nums text-ink-muted">
                    {Number(v.clicks).toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-2 tabular-nums">
                    {v.ctr === null ? (
                      <span className="text-ink-faint">no data</span>
                    ) : (
                      <span className="font-medium text-ink">{formatCtr(v.ctr)}</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {v.flagged > 0 ? (
                      <Badge tone="caution">
                        {v.flagged} campaign{v.flagged === 1 ? "" : "s"}
                      </Badge>
                    ) : (
                      <span className="text-2xs text-ink-faint">nothing flagged</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
        <Partial shown={m.leaderboard.length} total={Number(m.leaderboard_total)} />
      </Panel>

      <Panel
        title="Prepaid schedule burn-down"
        description="How far each live campaign has run against the run it was bought for. The rupee figure is the share of the prepaid total those elapsed days account for, not money spent during delivery."
      >
        {running.length === 0 ? (
          <Empty>
            No active campaign carries both a start and an end date, so there is no schedule to
            measure.
          </Empty>
        ) : (
          <div className="divide-y divide-line">
            {running.map(({ ad, sched }) => {
              return (
                <div key={ad.id} className="grid gap-3 py-3 sm:grid-cols-[1fr_16rem] sm:items-center">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-ink">{ad.title}</div>
                    <div className="mt-0.5 truncate text-2xs text-ink-faint">
                      {ad.brand_name ?? "Unknown vendor"}
                      {ad.placement ? ` · ${ad.placement}` : ""}
                    </div>
                  </div>
                  <Meter
                    value={sched.elapsedDays ?? 0}
                    max={sched.totalDays ?? 1}
                    tone={sched.fraction != null && sched.fraction > 0.9 ? "caution" : "neutral"}
                    title={`Day ${sched.elapsedDays} of ${sched.totalDays}`}
                    caption={
                      sched.prepaid != null && sched.committed != null ? (
                        <>
                          day {sched.elapsedDays} of {sched.totalDays} · {inr(sched.committed)} of{" "}
                          {inr(sched.prepaid)} delivered
                        </>
                      ) : (
                        <>
                          day {sched.elapsedDays} of {sched.totalDays} · no budget figure on this row
                        </>
                      )
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
        <Partial shown={m.running.length} total={Number(m.running_total)} />
      </Panel>

      <Panel
        title="Campaigns worth a look"
        description={`Served at least ${FLAG_MIN_IMPRESSIONS} times and either never clicked, or clicked so rarely the placement is effectively invisible. Rendered for review only: nothing here pauses, rejects or emails anyone.`}
      >
        {/*
          Said explicitly, because the brief asked for a conversions ratio and
          this is deliberately not one. Quietly substituting a different metric
          under the same name is how a dashboard starts lying.
        */}
        <Note className="mb-3">
          <span className="font-semibold text-ink">Not a conversion metric.</span> Cosora records no
          conversion event: <span className="font-mono text-2xs">advertisements</span> has an
          impression counter and a click counter and nothing else, and no table links a campaign to
          an RFQ, a quote or an order. A "clicks with zero conversions" ratio cannot be computed
          without a table that does not exist, so these two delivery signals stand in until one does.
        </Note>

        {flagged.length === 0 ? (
          <Empty>
            Nothing is flagged. Every campaign with more than {FLAG_MIN_IMPRESSIONS} impressions is
            getting clicks.
          </Empty>
        ) : (
          <div className="space-y-2">
            {flagged.map(({ ad, flag, why }) => (
              <Card key={ad.id} padded={false} className="flex flex-wrap items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-medium text-ink">{ad.title}</span>
                    <Badge tone="caution">
                      {flag === "never_clicked" ? "never clicked" : "very low CTR"}
                    </Badge>
                    {ad.status !== "active" && <Badge>{ad.status}</Badge>}
                  </div>
                  <div className="mt-0.5 text-2xs text-ink-faint">
                    {ad.brand_name ?? "Unknown vendor"} · {why}
                  </div>
                </div>
                <div className="text-right text-2xs tabular-nums text-ink-muted">
                  <div>{Number(ad.impressions).toLocaleString("en-IN")} impressions</div>
                  <div>{Number(ad.clicks).toLocaleString("en-IN")} clicks</div>
                </div>
              </Card>
            ))}
          </div>
        )}
        <Partial shown={m.flagged.length} total={Number(m.flagged_total)} />
      </Panel>
    </Stack>
  );
}
