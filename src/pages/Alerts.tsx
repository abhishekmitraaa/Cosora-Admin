/**
 * Alerts (Mitra, 2026-12-17: "the alerts are popping on every page, make a seperate alerts option and all the alerts
 * should come there and the tech team should have access to that").
 *
 * One place for what used to sit above every page:
 *   * the system alerts addressed to this person (lib/staffAlerts.ts): the embedding pipeline and billing incidents,
 *     for the people ticked on Admins › System alerts (every super admin while nobody is), and every tech team member;
 *   * for requirement reviewers, requirements that have waited longer than buyers are told review takes.
 * The sidebar's Alerts entry carries the count, so nothing is missed with the banners gone.
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button, Empty, ErrorNote, Explainer, Notice, Page, PageHeader, SkeletonList, Stack, Tabs } from "@/components/ui";
import { useAdminSession } from "@/hooks/useAdminSession";
import { canSee } from "@/lib/roles";
import { useRfqReviewStatus } from "@/lib/rfqReview";
import { useMarkStaffAlertsRead, useStaffAlerts, type StaffAlert } from "@/lib/staffAlerts";

const IST = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

export default function Alerts() {
  const { identity } = useAdminSession();
  const role = identity?.role ?? null;
  const me = identity?.id ?? null;
  const [tab, setTab] = useState<"unread" | "all">("unread");
  const alerts = useStaffAlerts(me, tab);
  const markRead = useMarkStaffAlertsRead();
  const [busy, setBusy] = useState(false);
  const rfq = useRfqReviewStatus(canSee(role, "rfq-review")).data;

  const mark = async (ids?: string[]) => {
    if (!me) return;
    setBusy(true);
    try {
      await markRead(me, ids);
    } catch (e) {
      toast.error(`Couldn't mark as read: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const unread = (alerts.data ?? []).filter((a) => !a.read);

  return (
    <Page>
      <PageHeader
        title="Alerts"
        subtitle="System alerts sent to you, and work that has waited too long. They stay here until you mark them read."
        actions={
          unread.length > 0 ? (
            <Button size="sm" disabled={busy} onClick={() => void mark()}>
              Mark all as read
            </Button>
          ) : undefined
        }
      />
      <Stack>
        <Explainer>
          System alerts (the search pipeline, payments that need a person) go to the people ticked on Admins › System
          alerts, every super admin while nobody is ticked, and everyone on the tech team. Each person sees only the
          alerts sent to them. Once Resend is set up, each alert is also emailed to their sign-in address.
        </Explainer>

        {rfq && rfq.overdue > 0 && (
          <Notice tone="caution" title="Requirements are waiting for review">
            {rfq.overdue === 1 ? "1 requirement has" : `${rfq.overdue} requirements have`} waited more than{" "}
            {rfq.overdueHours} hours. Buyers are told review takes a few hours on working days, and sellers don't see a
            requirement until it is approved.{" "}
            <Link to="/requirement-review" className="font-medium underline">
              Review them
            </Link>
          </Notice>
        )}

        <Tabs
          tabs={[
            { id: "unread", label: "Unread" },
            { id: "all", label: "All" },
          ]}
          active={tab}
          onChange={setTab}
        />

        {alerts.isLoading ? (
          <SkeletonList rows={3} height="h-16" />
        ) : alerts.error ? (
          <ErrorNote message={`Couldn't load your alerts: ${(alerts.error as Error).message}`} />
        ) : (alerts.data ?? []).length === 0 ? (
          <Empty>{tab === "unread" ? "No unread alerts." : "No alerts have been sent to you."}</Empty>
        ) : (
          <div className="space-y-3" data-testid="alerts-list">
            {(alerts.data ?? []).map((a) => (
              <AlertRow
                key={a.id}
                alert={a}
                canSeeHealth={canSee(role, "system-health")}
                canSeeBilling={canSee(role, "subscriptions")}
                busy={busy}
                onRead={() => void mark([a.id])}
              />
            ))}
          </div>
        )}
      </Stack>
    </Page>
  );
}

function AlertRow({
  alert: a,
  canSeeHealth,
  canSeeBilling,
  busy,
  onRead,
}: {
  alert: StaffAlert;
  canSeeHealth: boolean;
  canSeeBilling: boolean;
  busy: boolean;
  onRead: () => void;
}) {
  return (
    <Notice tone={a.read ? "neutral" : "critical"} title={a.title}>
      {a.body}{" "}
      <span className="text-ink-faint">({IST(a.createdAt)})</span>
      <span className="mt-1 flex flex-wrap gap-3">
        {a.kind === "system" && canSeeHealth && (
          <Link to="/system-health" className="font-medium underline">
            System Health
          </Link>
        )}
        {a.kind === "billing_incident" && canSeeBilling && (
          <Link to="/subscriptions" className="font-medium underline">
            Subscriptions
          </Link>
        )}
        {a.read ? (
          <span className="text-ink-faint">Read</span>
        ) : (
          <button type="button" disabled={busy} onClick={onRead} className="font-medium underline disabled:opacity-50">
            Mark as read
          </button>
        )}
      </span>
    </Notice>
  );
}
