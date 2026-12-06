/**
 * The signed-in staff member's own system alerts (buyer repo migration 20261207100000; Mitra, 2026-12-07: "the
 * embedding alerts will come to the admin account").
 *
 * The database writes an alert as a row in public.notifications for each person chosen on Admins › System alerts
 * (every super admin while nobody is chosen): kind 'system' for the embedding pipeline, 'billing_incident' for a
 * payment that needs a person. Neither marketplace bell shows them (audience 'staff'), so Cosora-Admin shows the
 * unread ones above every page until they are marked read. A person reads and marks only their own rows (RLS).
 */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export interface StaffAlert {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  createdAt: string;
}

const KEY = ["staff-alerts", "unread"] as const;

export function useStaffAlerts(profileId: string | null | undefined) {
  return useQuery({
    queryKey: [...KEY, profileId ?? null],
    enabled: Boolean(profileId),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<StaffAlert[]> => {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, kind, title, body, created_at")
        .eq("profile_id", profileId as string)
        .eq("audience", "staff")
        .eq("read", false)
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw new Error(error.message);
      return (data ?? []).map((n) => ({
        id: n.id as string,
        kind: n.kind as string,
        title: (n.title as string) ?? "System alert",
        body: (n.body as string | null) ?? null,
        createdAt: n.created_at as string,
      }));
    },
  });
}

export function useMarkStaffAlertRead() {
  const qc = useQueryClient();
  return async (id: string): Promise<void> => {
    const { error } = await supabase.from("notifications").update({ read: true }).eq("id", id);
    if (error) throw new Error(error.message);
    await qc.invalidateQueries({ queryKey: KEY });
  };
}
