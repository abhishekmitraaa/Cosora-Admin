import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Activity } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRole } from "@/hooks/useAdminSession";
import { NotificationDeliveryPanel } from "@/components/NotificationDeliveryPanel";
import {
  Badge,
  Empty,
  ErrorNote,
  Note,
  Page,
  PageHeader,
  Panel,
  SkeletonList,
  Stack,
  Stat,
  Table,
} from "@/components/ui";

/**
 * SYSTEM HEALTH — embedding pipeline.
 *
 * WHY THIS PAGE EXISTS. This project lost three days to a silent 100% failure:
 * the embedding worker's Vault secret was missing, so every run was a no-op,
 * and because a SQL statement that does nothing still SUCCEEDS, pg_cron
 * recorded `status = 'succeeded'` 3,960 consecutive times over a dead pipeline.
 * Nothing was embedded, no search was semantic, and nothing anywhere said so.
 *
 * `embedding_pipeline_health()` was written afterwards to catch exactly that,
 * and a cron now samples it every 10 minutes into
 * `embedding_pipeline_health_log`. But until this page, the only places that
 * history surfaced were `cron.job_run_details` (a failed run) and the
 * buyer/vendor app's own /notifications page — checked, it does render these,
 * because it filters no `kind` and falls back gracefully on unknown ones. That
 * is the wrong app: admins work here.
 *
 * READ PATH. `admin_embedding_pipeline_health()` — a SECURITY DEFINER reader
 * gated on super_admin/vendor_ops. The log table itself stays service_role-only
 * with RLS on and no policies; nothing in a browser should be able to write it,
 * so it is not granted to `authenticated` just to make a page possible.
 *
 * Read-only. There is no mutation on this page — the correct response to a bad
 * status is to go and fix the pipeline, not to dismiss a row.
 *
 * REFUSED ANALYTICS EVENTS (MPF-23, 2026-09-25). log_engagement_event() used to
 * swallow every error, so an event with a bad type or source vanished without a
 * trace. It now records each such failure in admin.engagement_event_failures, one
 * row per hour per error with a count, and this page lists the last 7 days through
 * admin_engagement_event_failures() (same super_admin/vendor_ops gate). An unknown
 * product, ad or vendor id stays quiet: that is junk a client can send.
 *
 * SCHEDULED JOBS (admin completion, Phase 2, 2026-09-27). Every pg_cron job was
 * deleted on 2026-09-26 and the essential ones came back on 2026-09-27 (textile-spark-net
 * migration 20260927153142). This page shows each job's last run and its last 24 hours
 * through admin_cron_status() (same super_admin/vendor_ops gate), and warns when the
 * health history itself has gone quiet, because a sample that stops arriving looks
 * exactly like a healthy one that hasn't changed.
 */

interface FailureRow {
  hour: string;
  error_code: string;
  constraint_name: string;
  count: number;
  message: string | null;
  last_event_type: string | null;
  last_source: string | null;
  last_at: string;
}

interface CronRow {
  jobname: string;
  schedule: string;
  active: boolean;
  last_status: string | null;
  last_started_at: string | null;
  last_finished_at: string | null;
  last_message: string | null;
  runs_24h: number;
  failures_24h: number;
}

/**
 * What each job is for (review AR-M10, 2026-11-22: 18 of production's 26 jobs were missing,
 * so a stopped view fold or notification dispatch never turned amber). How long a gap is
 * still normal comes from the job's own schedule (`expectedGapMinutes`), so a job added
 * later is watched too; `maxGapMinutes` here only overrides that.
 */
const JOBS: Record<string, { purpose: string; maxGapMinutes?: number }> = {
  "account-deletion-sweep": { purpose: "Anonymizes accounts past their 14-day cooling-off" },
  "account-deletion-sweep-alarm": { purpose: "Fails loudly if the deletion sweep cannot authenticate" },
  "ad-impressions-fold": { purpose: "Adds queued ad impressions to the campaigns' counts" },
  "admin-activity-prune": { purpose: "Deletes admin page visits older than 180 days" },
  "ads-schedule-sweep": { purpose: "Starts scheduled campaigns and ends finished ones" },
  "billing-reconcile": { purpose: "Completes paid orders whose confirmation never arrived" },
  "blog-scheduled-sweep": { purpose: "Publishes blog articles at their scheduled time" },
  "crm-followups": { purpose: "Sends sellers their CRM follow-up reminders" },
  "cron-history-prune": { purpose: "Deletes job history (successes after 2 days, failures after 14)" },
  "customer-summary-refresh": { purpose: "Rebuilds the Customers summary" },
  "daily-dedupe-prune": { purpose: "Clears the daily view, enquiry and click dedupe tables" },
  "embedding-health-alarm": { purpose: "Alerts admins when the embedding pipeline stalls" },
  "embedding-health-log": { purpose: "Samples the embedding pipeline for this page" },
  "embedding-worker": { purpose: "Embeds new listings and requirements for search" },
  "faq-snapshots-refresh": { purpose: "Rebuilds the FAQ files the site reads" },
  "feed-rank-refresh": { purpose: "Recomputes the buyer feeds' ranking keys" },
  "fx-rates-refresh": { purpose: "Refreshes display-currency rates" },
  "image-cdn-purge": { purpose: "Clears deleted and replaced pictures from the Bunny CDN" },
  "lead-alert-digest": { purpose: "Sends sellers their daily lead digest" },
  "notification-dispatch": { purpose: "Sends queued emails, WhatsApp and SMS messages" },
  "product-views-fold": { purpose: "Adds queued product views to the listings' counts" },
  "prune-embed-rate-limit": { purpose: "Clears old embedding rate-limit rows" },
  "prune-query-embedding-cache": { purpose: "Clears old cached search embeddings" },
  "registration-uploads-sweep": { purpose: "Deletes registration uploads nothing uses, 30 days after upload" },
  "rfq-deadline-close": { purpose: "Closes requirements past their deadline" },
  "search-trends-refresh": { purpose: "Recomputes trending searches for /search" },
  "subscription-expiry-sweep": { purpose: "Sends plan reminders, starts grace days and lapses plans" },
  "vendor-catalog-recompute": { purpose: "Re-embeds sellers' catalogues after listing changes" },
  "vendor-standing-refresh": { purpose: "Recomputes seller Standing for rankings" },
  "web-vitals-prune": { purpose: "Deletes real visitors' page-speed rows older than 90 days" },
};

/**
 * Twice the interval a cron schedule implies (at least 10 minutes), so one missed tick is
 * noticed without every delayed run turning the badge amber. null when it can't be read.
 */
export function expectedGapMinutes(schedule: string): number | null {
  const f = schedule.trim().split(/\s+/);
  if (f.length !== 5) return null;
  const [m, h, dom, mon, dow] = f;
  const step = (x: string) => {
    const s = /\/(\d+)$/.exec(x);
    return s ? Number(s[1]) : null;
  };
  let interval: number | null = null;
  if (dom !== "*" || mon !== "*") interval = 31 * 1440;
  else if (dow !== "*") interval = 7 * 1440;
  else if (h === "*") interval = m === "*" ? 1 : (step(m) ?? 60);
  else if (step(h) !== null) interval = step(h)! * 60;
  else if (/^\d+(,\d+)*$/.test(h)) interval = h.includes(",") ? 1440 / h.split(",").length : 1440;
  if (interval === null || !Number.isFinite(interval)) return null;
  return Math.max(2 * interval, 10);
}

/** Minutes between now and an ISO instant. */
const minutesSince = (iso: string) => (Date.now() - new Date(iso).getTime()) / 60_000;

interface HealthRow {
  checked_at: string;
  status: string;
  reason: string | null;
  queue_depth: number | null;
  products_missing: number | null;
  rfqs_missing: number | null;
  videos_missing: number | null;
  vault_secret_ok: boolean | null;
}

// OK / WARN / CRITICAL are the three values embedding_pipeline_health() returns.
// Anything else is treated as a warning rather than assumed benign — an
// unrecognised status is not evidence of health.
function toneFor(status: string): "positive" | "caution" | "critical" {
  if (status === "OK") return "positive";
  if (status === "CRITICAL") return "critical";
  return "caution";
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const USAGE_DAYS = 14;

type UsageRow = {
  day: string;
  source_table: string;
  jobs_processed: number;
  chars_embedded: number;
  est_usd: number;
  avg_queue_seconds: number | null;
  max_queue_seconds: number | null;
  retried_jobs: number;
};

type CspRow = {
  id: number;
  directive: string;
  blocked: string;
  document_path: string;
  source: string | null;
  sample: string | null;
  disposition: string | null;
  hits: number;
  first_seen: string;
  last_seen: string;
};

type VitalsRow = { route: string; form: string; metric: string; samples: number; p75: number };
const VITALS_DAYS = 7;
const VITALS = ["lcp", "inp", "cls", "fcp", "ttfb"] as const;
// Google's Core Web Vitals bands at the 75th percentile: good up to the first number, poor past the second.
const VITAL_BANDS: Record<(typeof VITALS)[number], [number, number]> = {
  lcp: [2500, 4000],
  inp: [200, 500],
  cls: [0.1, 0.25],
  fcp: [1800, 3000],
  ttfb: [800, 1800],
};
const vitalTone = (metric: (typeof VITALS)[number], v: number) =>
  v <= VITAL_BANDS[metric][0] ? "positive" : v <= VITAL_BANDS[metric][1] ? "caution" : "critical";
const vitalText = (metric: (typeof VITALS)[number], v: number) =>
  metric === "cls" ? v.toFixed(3) : v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${Math.round(v)} ms`;

/** One line per page and form factor, with each metric's p75; most-sampled first. */
function vitalsByPage(rows: VitalsRow[]) {
  const byKey = new Map<string, { route: string; form: string; samples: number; p75: Partial<Record<string, number>> }>();
  for (const r of rows) {
    const k = `${r.route} ${r.form}`;
    const e = byKey.get(k) ?? { route: r.route, form: r.form, samples: 0, p75: {} };
    e.p75[r.metric] = Number(r.p75);
    e.samples = Math.max(e.samples, Number(r.samples));
    byKey.set(k, e);
  }
  return [...byKey.values()].sort((a, b) => b.samples - a.samples);
}

export default function SystemHealth() {
  // Super admins may send themselves a delivery test (subscriptions P2); nothing else here writes.
  const role = useRole();
  const { data, isPending, error } = useQuery({
    queryKey: ["admin_embedding_pipeline_health"],
    queryFn: async (): Promise<HealthRow[]> => {
      const { data, error } = await supabase.rpc("admin_embedding_pipeline_health", { p_limit: 60 });
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as HealthRow[];
    },
    // The cron samples every 10 minutes, so anything tighter is just polling an
    // unchanged row.
    staleTime: 5 * 60_000,
    refetchInterval: 5 * 60_000,
  });

  const failures = useQuery({
    queryKey: ["admin_engagement_event_failures"],
    queryFn: async (): Promise<FailureRow[]> => {
      const { data, error } = await supabase.rpc("admin_engagement_event_failures", { p_days: 7 });
      if (error) throw new Error(error.message);
      return (data ?? []) as FailureRow[];
    },
    staleTime: 5 * 60_000,
  });
  const cron = useQuery({
    queryKey: ["admin_cron_status"],
    queryFn: async (): Promise<CronRow[]> => {
      const { data, error } = await supabase.rpc("admin_cron_status");
      if (error) throw new Error(error.message);
      return (data ?? []) as CronRow[];
    },
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  const cronRows = cron.data ?? [];
  // Embedding usage per India day (AR-L39) and the buyer site's CSP reports (AR-L40).
  const usage = useQuery({
    queryKey: ["admin_embedding_usage", USAGE_DAYS],
    queryFn: async (): Promise<UsageRow[]> => {
      const { data, error } = await supabase.rpc("admin_embedding_usage" as never, { p_days: USAGE_DAYS } as never);
      if (error) throw new Error((error as { message: string }).message);
      return (data ?? []) as UsageRow[];
    },
    staleTime: 10 * 60_000,
  });
  const csp = useQuery({
    queryKey: ["admin_csp_violations"],
    queryFn: async (): Promise<CspRow[]> => {
      const { data, error } = await supabase.rpc("admin_csp_violations" as never, { p_limit: 100 } as never);
      if (error) throw new Error((error as { message: string }).message);
      return (data ?? []) as CspRow[];
    },
    staleTime: 5 * 60_000,
  });
  // Real visitors' page speed (buyer app, performance audit 2026-11-29 R-3; migration 20261129120000).
  const vitals = useQuery({
    queryKey: ["admin_web_vitals_summary", VITALS_DAYS],
    queryFn: async (): Promise<VitalsRow[]> => {
      const { data, error } = await supabase.rpc("admin_web_vitals_summary" as never, { p_days: VITALS_DAYS } as never);
      if (error) throw new Error((error as { message: string }).message);
      return (data ?? []) as VitalsRow[];
    },
    staleTime: 10 * 60_000,
  });
  const usageRows = usage.data ?? [];
  const usageUsd = usageRows.reduce((n, r) => n + Number(r.est_usd ?? 0), 0);
  const usageJobs = usageRows.reduce((n, r) => n + Number(r.jobs_processed ?? 0), 0);

  const failureRows = failures.data ?? [];
  const refused = failureRows.reduce((n, r) => n + r.count, 0);

  const rows = data ?? [];
  const latest = rows[0];
  // "Has this been unhealthy at all recently?" is the question this page is for,
  // and it is not answered by the newest row alone — a pipeline that failed for
  // an hour and recovered still needs looking at.
  const unhealthy = rows.filter((r) => r.status !== "OK");
  // A sample that stops arriving looks like a healthy one that hasn't changed.
  // embedding-health-log runs every 10 minutes; past 20, say so.
  const sampleAge = latest ? minutesSince(latest.checked_at) : null;
  const stale = sampleAge !== null && sampleAge > 20;

  return (
    <Page>
      <PageHeader
        title="System Health"
        subtitle="Scheduled jobs, notification delivery, the embedding pipeline (sampled every 10 minutes) and analytics events that couldn't be recorded."
        actions={
          latest ? (
            <Badge tone={toneFor(latest.status)} dot>
              {latest.status}
            </Badge>
          ) : undefined
        }
      />

      <Stack>
        <NotificationDeliveryPanel canTest={role === "super_admin"} />

        <Panel
          title="Current status"
          description="The most recent sample of embedding_pipeline_health()."
        >
          {isPending ? (
            <SkeletonList rows={1} height="h-20" />
          ) : error ? (
            <ErrorNote message={`The pipeline samples couldn't load: ${(error as Error).message}`} />
          ) : !latest ? (
            <Empty>
              No samples recorded yet. The embedding-health-log cron writes one every 10 minutes.
            </Empty>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              <Stat label="Status" value={latest.status} tone={toneFor(latest.status)} />
              <Stat label="Queue depth" value={String(latest.queue_depth ?? 0)} />
              <Stat label="Products missing" value={String(latest.products_missing ?? 0)} />
              <Stat label="RFQs missing" value={String(latest.rfqs_missing ?? 0)} />
              <Stat label="Videos missing" value={String(latest.videos_missing ?? 0)} />
            </div>
          )}
          {latest && stale && (
            <Note className="mt-4">
              <strong>No new sample for {Math.round(sampleAge!)} minutes.</strong> The
              embedding-health-log job samples every 10 minutes, so this status may be out of date.
              Check its last run under Scheduled jobs below.
            </Note>
          )}
          {latest && (
            <Note className="mt-4">
              {latest.reason ?? "no reason reported"} — checked {fmt(latest.checked_at)}.
              {latest.vault_secret_ok === false && (
                <>
                  {" "}
                  <strong>The worker's Vault secret is missing.</strong> This is the exact condition
                  that caused the three-day silent outage; the pipeline is a no-op until it is
                  restored.
                </>
              )}
            </Note>
          )}
        </Panel>

        <Panel
          title="Scheduled jobs"
          description="Database jobs that run on a timer. The every-minute embedding worker is off until OpenAI billing is on, so the pipeline above reports its queue growing."
        >
          {cron.error ? (
            <ErrorNote message={(cron.error as Error).message} />
          ) : cron.isPending ? (
            <SkeletonList rows={4} height="h-10" />
          ) : cronRows.length === 0 ? (
            <Empty>No scheduled jobs exist.</Empty>
          ) : (
            <Table head={["Job", "Schedule (UTC)", "Last run", "Last 24 h", "Last message"]}>
              {cronRows.map((j) => {
                const info = JOBS[j.jobname];
                const gap = info?.maxGapMinutes ?? expectedGapMinutes(j.schedule);
                const late =
                  j.active &&
                  gap !== null &&
                  j.last_started_at !== null &&
                  minutesSince(j.last_started_at) > gap;
                return (
                  <tr key={j.jobname}>
                    <td className="px-3 py-2">
                      <span className="font-mono text-xs text-ink">{j.jobname}</span>
                      {info && <span className="block text-2xs text-ink-faint">{info.purpose}</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-2xs text-ink-muted">
                      {j.schedule}
                      {!j.active && (
                        <span className="ml-2">
                          <Badge tone="caution">paused</Badge>
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      {j.last_started_at === null ? (
                        <span className="text-ink-faint">not run yet</span>
                      ) : (
                        <>
                          <Badge
                            tone={
                              j.last_status === "succeeded"
                                ? "positive"
                                : j.last_status === "failed"
                                  ? "critical"
                                  : "neutral"
                            }
                            dot
                          >
                            {j.last_status ?? "unknown"}
                          </Badge>
                          <span
                            className={`ml-2 text-2xs ${late ? "font-medium text-caution-fg" : "text-ink-faint"}`}
                          >
                            {formatDistanceToNow(new Date(j.last_started_at), { addSuffix: true })}
                            {late && " (overdue)"}
                          </span>
                        </>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums text-ink-muted">
                      {j.runs_24h}
                      {j.failures_24h > 0 && (
                        <span className="ml-2">
                          <Badge tone="critical">{j.failures_24h} failed</Badge>
                        </span>
                      )}
                    </td>
                    <td
                      className="max-w-[20rem] truncate px-3 py-2 text-2xs text-ink-muted"
                      title={j.last_message ?? undefined}
                    >
                      {j.last_message || "—"}
                    </td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Panel>

        <Panel
          title="Recent samples"
          description={
            unhealthy.length > 0
              ? `${unhealthy.length} of the last ${rows.length} samples were not OK.`
              : "Last 60 samples (about 10 hours)."
          }
        >
          {isPending ? (
            <SkeletonList rows={4} height="h-10" />
          ) : error ? (
            <ErrorNote message={`The pipeline samples couldn't load: ${(error as Error).message}`} />
          ) : rows.length === 0 ? (
            <Empty>Nothing recorded yet.</Empty>
          ) : (
            <Table head={["Checked", "Status", "Queue", "Missing (P/R/V)", "Vault", "Reason"]}>
              {rows.map((r) => (
                <tr key={r.checked_at}>
                  <td className="whitespace-nowrap px-3 py-2 text-ink-muted">{fmt(r.checked_at)}</td>
                  <td className="px-3 py-2">
                    <Badge tone={toneFor(r.status)} dot>
                      {r.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 tabular-nums">{r.queue_depth ?? 0}</td>
                  <td className="px-3 py-2 tabular-nums">
                    {r.products_missing ?? 0} / {r.rfqs_missing ?? 0} / {r.videos_missing ?? 0}
                  </td>
                  <td className="px-3 py-2">
                    {r.vault_secret_ok === false ? (
                      <Badge tone="critical">missing</Badge>
                    ) : (
                      <span className="text-ink-faint">ok</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-ink-muted">{r.reason ?? "—"}</td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>

        <Panel
          title="Analytics events refused"
          description={
            refused > 0
              ? `${refused} event${refused === 1 ? "" : "s"} in the last 7 days couldn't be recorded. Vendors' view and click counts are missing them.`
              : "Events log_engagement_event() couldn't record, last 7 days. An unknown product, ad or vendor id is not counted here."
          }
        >
          {failures.error ? (
            <ErrorNote message={(failures.error as Error).message} />
          ) : failures.isPending ? (
            <SkeletonList rows={2} height="h-10" />
          ) : failureRows.length === 0 ? (
            <Empty>None in the last 7 days.</Empty>
          ) : (
            <Table head={["Hour", "Error", "Count", "Last event type / source", "Message"]}>
              {failureRows.map((r) => (
                <tr key={`${r.hour}-${r.error_code}-${r.constraint_name}`}>
                  <td className="whitespace-nowrap px-3 py-2 text-ink-muted">{fmt(r.hour)}</td>
                  <td className="px-3 py-2">
                    <Badge tone="caution">{r.constraint_name || r.error_code}</Badge>
                  </td>
                  <td className="px-3 py-2 tabular-nums">{r.count}</td>
                  <td className="px-3 py-2 font-mono text-2xs">
                    {r.last_event_type ?? "—"} / {r.last_source ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-ink-muted">{r.message ?? "—"}</td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>

        <Panel
          title="Embedding usage"
          description={
            usageRows.length > 0
              ? `Last ${USAGE_DAYS} days (India time): ${usageJobs.toLocaleString("en-IN")} jobs, about $${usageUsd.toFixed(2)} of OpenAI embeddings (estimated from characters sent, about 4 a token).`
              : `Embedding jobs finished per day and table, last ${USAGE_DAYS} days (India time), with an estimate of the OpenAI cost.`
          }
        >
          {usage.error ? (
            <ErrorNote message={`Embedding usage couldn't load: ${(usage.error as Error).message}`} />
          ) : usage.isPending ? (
            <SkeletonList rows={2} height="h-10" />
          ) : usageRows.length === 0 ? (
            <Empty>No embedding jobs finished in the last {USAGE_DAYS} days.</Empty>
          ) : (
            <Table head={["Day", "Table", "Jobs", "Characters", "Est. cost", "Queue wait (avg / max)", "Retried"]}>
              {usageRows.map((r) => (
                <tr key={`${r.day}-${r.source_table}`}>
                  <td className="whitespace-nowrap px-3 py-2 text-ink-muted">{r.day}</td>
                  <td className="px-3 py-2 font-mono text-2xs">{r.source_table}</td>
                  <td className="px-3 py-2 tabular-nums">{Number(r.jobs_processed).toLocaleString("en-IN")}</td>
                  <td className="px-3 py-2 tabular-nums">{Number(r.chars_embedded).toLocaleString("en-IN")}</td>
                  <td className="px-3 py-2 tabular-nums">${Number(r.est_usd).toFixed(4)}</td>
                  <td className="whitespace-nowrap px-3 py-2 tabular-nums text-ink-muted">
                    {r.avg_queue_seconds ?? "—"} s / {r.max_queue_seconds ?? "—"} s
                  </td>
                  <td className="px-3 py-2 tabular-nums">
                    {r.retried_jobs > 0 ? <Badge tone="caution">{r.retried_jobs}</Badge> : 0}
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>

        <Panel
          title={`Real visitors' page speed (last ${VITALS_DAYS} days)`}
          description="Measured in visitors' own browsers on cosora.in, one sample per page load: the 75th percentile of each Core Web Vital per page and screen size. Green is Google's 'good', amber 'needs improvement', red 'poor'. Pages are route patterns; nobody is identified."
        >
          {vitals.error ? (
            <ErrorNote message={`Page speed couldn't load: ${(vitals.error as Error).message}`} />
          ) : vitals.isPending ? (
            <SkeletonList rows={2} height="h-10" />
          ) : (vitals.data ?? []).length === 0 ? (
            <Empty>No samples yet.</Empty>
          ) : (
            <Table head={["Page", "Screen", "Samples", "LCP", "INP", "CLS", "FCP", "TTFB"]}>
              {vitalsByPage(vitals.data ?? []).map((r) => (
                <tr key={`${r.route}-${r.form}`}>
                  <td className="max-w-[14rem] break-all px-3 py-2 font-mono text-2xs">{r.route}</td>
                  <td className="px-3 py-2 text-ink-muted">{r.form}</td>
                  <td className="px-3 py-2 tabular-nums">{r.samples.toLocaleString("en-IN")}</td>
                  {VITALS.map((m) => (
                    <td key={m} className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {r.p75[m] === undefined ? "—" : <Badge tone={vitalTone(m, r.p75[m]!)}>{vitalText(m, r.p75[m]!)}</Badge>}
                    </td>
                  ))}
                </tr>
              ))}
            </Table>
          )}
        </Panel>

        <Panel
          title="Content Security Policy reports"
          description="What browsers on cosora.in reported their security policy would block (report-only: nothing was blocked), grouped by directive, address and page; newest first, 100 at most."
        >
          {csp.error ? (
            <ErrorNote message={`CSP reports couldn't load: ${(csp.error as Error).message}`} />
          ) : csp.isPending ? (
            <SkeletonList rows={2} height="h-10" />
          ) : (csp.data ?? []).length === 0 ? (
            <Empty>No reports.</Empty>
          ) : (
            <Table head={["Last seen", "Directive", "Blocked", "Page", "Hits", "First seen"]}>
              {(csp.data ?? []).map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap px-3 py-2 text-ink-muted">{fmt(r.last_seen)}</td>
                  <td className="px-3 py-2">
                    <Badge tone={r.disposition === "enforce" ? "critical" : "caution"}>{r.directive}</Badge>
                  </td>
                  <td className="max-w-[16rem] break-all px-3 py-2 font-mono text-2xs" title={r.sample ?? undefined}>
                    {r.blocked}
                  </td>
                  <td className="max-w-[12rem] break-all px-3 py-2 font-mono text-2xs">{r.document_path}</td>
                  <td className="px-3 py-2 tabular-nums">{r.hits.toLocaleString("en-IN")}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-ink-muted">{fmt(r.first_seen)}</td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>

        <Note>
          <Activity className="mr-1.5 inline h-3.5 w-3.5" aria-hidden />
          A non-OK transition also writes an in-app notification to every admin, and — if an admin
          has created the <code>embedding_alert_webhook_url</code> Vault secret — POSTs CRITICAL
          (not WARN) to that URL. No webhook is configured by default, so that path is inert until
          someone opts in; it needs no redeploy to enable.
        </Note>
      </Stack>
    </Page>
  );
}
