import { useState } from "react";
import { Link } from "react-router-dom";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { OVERDUE_DAYS, QUEUE_PAGE, decideBrandName, fetchBrandNameQueue, type BrandNameRow, type Cursor } from "@/lib/registrations";
import { Badge, Button, Card, Empty, ErrorNote, Modal, SkeletonList, Textarea } from "@/components/ui";

/**
 * Registrations › Business names (Mitra, 2026-12-23): a registered seller's new name waits here, and the old one stays
 * on the platform until it is approved. A decision names the request on screen: if the seller has since asked for
 * another name, it is refused and the list reloads.
 */
export default function BrandNameQueue({ writable }: { writable: boolean }) {
  const qc = useQueryClient();
  const [refusing, setRefusing] = useState<BrandNameRow | null>(null);
  const [reason, setReason] = useState("");

  const queue = useInfiniteQuery({
    queryKey: ["registrations", "names"],
    initialPageParam: null as Cursor | null,
    queryFn: ({ pageParam }) => fetchBrandNameQueue(pageParam),
    getNextPageParam: (last) => {
      const r = last[last.length - 1];
      return last.length < QUEUE_PAGE || !r ? undefined : { at: r.created_at, id: r.id };
    },
  });

  const decide = useMutation({
    mutationFn: ({ row, approve, why }: { row: BrandNameRow; approve: boolean; why: string | null }) =>
      decideBrandName(row.id, approve, why),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["registrations"] });
      void qc.invalidateQueries({ queryKey: ["vendor"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function refuse() {
    if (!refusing || !reason.trim()) return;
    decide.mutate(
      { row: refusing, approve: false, why: reason.trim() },
      {
        onSuccess: () => toast.success(`${refusing.live_name ?? "The seller"} keeps its current name`),
        onSettled: () => {
          setRefusing(null);
          setReason("");
        },
      },
    );
  }

  if (queue.isLoading) return <SkeletonList rows={3} height="h-20" />;
  if (queue.error) return <ErrorNote message={(queue.error as Error).message} />;
  const rows = queue.data?.pages.flat() ?? [];
  if (rows.length === 0) return <Empty>No business names waiting for approval.</Empty>;

  return (
    <div className="space-y-2.5" data-testid="brand-name-queue">
      {rows.map((r) => (
        <Card key={r.id} className="py-3">
          <div className="flex flex-wrap items-center gap-3" data-testid="brand-name-row">
            <div className="min-w-[220px] flex-1">
              <p className="break-words font-semibold text-ink">{r.new_name}</p>
              <p className="mt-0.5 break-words text-sm text-ink-muted">
                Now:{" "}
                <Link to={`/vendors/${r.vendor_id}`} className="text-ink hover:underline">
                  {r.live_name ?? "Unnamed seller"}
                </Link>
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge tone={r.days_waiting > OVERDUE_DAYS ? "critical" : r.days_waiting >= 3 ? "caution" : "neutral"}>
                  {r.days_waiting === 0 ? "today" : r.days_waiting === 1 ? "1 day waiting" : `${r.days_waiting} days waiting`}
                </Badge>
                {r.is_verified && <Badge tone="caution">verified seller: the badge stays with the new name</Badge>}
                {r.same_name > 0 && (
                  <Badge tone="critical">
                    {r.same_name === 1 ? "another seller already uses this name" : `${r.same_name} other sellers already use this name`}
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button variant="primary" disabled={!writable || decide.isPending}
                onClick={() => decide.mutate(
                  { row: r, approve: true, why: null },
                  { onSuccess: () => toast.success(`${r.new_name} is live`) },
                )}>
                Approve
              </Button>
              <Button variant="danger" disabled={!writable || decide.isPending}
                onClick={() => {
                  setRefusing(r);
                  setReason("");
                }}>
                Refuse
              </Button>
            </div>
          </div>
        </Card>
      ))}
      {queue.hasNextPage && (
        <div className="flex justify-center pt-1">
          <Button disabled={queue.isFetchingNextPage} onClick={() => void queue.fetchNextPage()}>
            {queue.isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}

      <Modal open={refusing !== null} title={`Refuse “${refusing?.new_name ?? ""}”`} onClose={() => setRefusing(null)}>
        <p className="mb-2 text-sm text-ink-muted">
          The seller sees this reason and keeps the name {refusing?.live_name ?? "they have now"}.
        </p>
        <Textarea rows={4} autoFocus maxLength={500} value={reason}
          placeholder="e.g. This name belongs to another business. Send us your registration certificate if it is yours."
          onChange={(e) => setReason(e.target.value)} />
        <div className="mt-3 flex justify-end gap-2">
          <Button onClick={() => setRefusing(null)}>Cancel</Button>
          <Button variant="danger" disabled={!reason.trim() || decide.isPending} onClick={refuse}>
            Refuse the name
          </Button>
        </div>
      </Modal>
    </div>
  );
}
