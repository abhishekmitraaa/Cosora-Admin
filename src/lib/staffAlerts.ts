/**
 * The signed-in staff member's own system alerts (buyer repo migration 20261207100000; Mitra, 2026-12-07: "the
 * embedding alerts will come to the admin account").
 *
 * The database writes an alert as a row in public.notifications for each person chosen on Admins › System alerts
 * (every super admin while nobody is chosen) and, since 2026-12-17, every active tech team member (buyer repo
 * 20261217120100): kind 'system' for the embedding pipeline, 'billing_incident' for a payment that needs a person.
 * Neither marketplace bell shows them (audience 'staff'). Cosora-Admin lists them on the Alerts page (Mitra,
 * 2026-12-17: "make a seperate alerts option and all the alerts should come there"), with the unread count on its
 * sidebar entry; they no longer sit above every page. A person reads and marks only their own rows (RLS).
 */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export interface StaffAlert {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  read: boolean;
  createdAt: string;
}

const KEY = ["staff-alerts"] as const;

/** How many of this person's alerts are unread, for the sidebar's badge. */
export function useStaffAlertCount(profileId: string | null | undefined) {
  return useQuery({
    queryKey: [...KEY, "unread-count", profileId ?? null],
    enabled: Boolean(profileId),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<number> => {
      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("profile_id", profileId as string)
        .eq("audience", "staff")
        .eq("read", false);
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
  });
}

/** This person's alerts, newest first: the unread ones, or the latest 100 of all. */
export function useStaffAlerts(profileId: string | null | undefined, which: "unread" | "all") {
  return useQuery({
    queryKey: [...KEY, "list", which, profileId ?? null],
    enabled: Boolean(profileId),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<StaffAlert[]> => {
      let q = supabase
        .from("notifications")
        .select("id, kind, title, body, read, created_at")
        .eq("profile_id", profileId as string)
        .eq("audience", "staff");
      if (which === "unread") q = q.eq("read", false);
      const { data, error } = await q.order("created_at", { ascending: false }).limit(100);
      if (error) throw new Error(error.message);
      return (data ?? []).map((n) => ({
        id: n.id as string,
        kind: n.kind as string,
        title: (n.title as string) ?? "System alert",
        body: (n.body as string | null) ?? null,
        read: Boolean(n.read),
        createdAt: n.created_at as string,
      }));
    },
  });
}

/** Marks alerts read: the ids given, or every unread one of this person's. */
export function useMarkStaffAlertsRead() {
  const qc = useQueryClient();
  return async (profileId: string, ids?: string[]): Promise<void> => {
    let q = supabase
      .from("notifications")
      .update({ read: true })
      .eq("profile_id", profileId)
      .eq("audience", "staff")
      .eq("read", false);
    if (ids) q = q.in("id", ids);
    const { error } = await q;
    if (error) throw new Error(error.message);
    await qc.invalidateQueries({ queryKey: KEY });
  };
}
