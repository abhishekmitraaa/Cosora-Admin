import { useState } from "react";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { toast } from "sonner";
import { MessageSquareWarning, Regex } from "lucide-react";
import { supabase, describeWriteError } from "@/lib/supabase";
import { canWrite, readOnlyReason } from "@/lib/roles";
import { useRole } from "@/hooks/useAdminSession";
import { fetchParticipants, participantLabel, resolveSides, type Participant } from "@/lib/chat";
import ReasonPicker from "@/components/ReasonPicker";
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorNote,
  Page,
  PageHeader,
  ReadOnlyBanner,
  SkeletonList,
  StatusBadge,
  Tabs, Explainer } from "@/components/ui";
import { useUrlState } from "@/hooks/useUrlState";
import type { Database } from "@/lib/database.types";
import { useConfirm } from "@/components/Confirm";

interface ReviewRow {
  id: string;
  source: string;
  reported_reason: string | null;
  created_at: string;
  conversation_id: string;
  status: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  /** The admin's verdict vocabulary — distinct from reported_reason above. */
  reason: { reason: string } | null;
  pattern: { label: string; pattern: string } | null;
  flagged: { id: string; body: string | null; kind: string; created_at: string; sender_id: string } | null;
  conversation: { id: string; status: string; user_a: string; user_b: string } | null;
}

type Side = "buyer" | "vendor";

/**
 * Same shape as Products.tsx's TABS: the queue first, then the closed states as
 * an audit trail. Without them a resolved review vanished the moment it was
 * decided, so there was no way to answer "what did we do about this last time?"
 * — and `conversation_reviews` keeps every verdict precisely so that question
 * can be answered.
 */
const SUBTITLE =
  "Conversations held for review, by a flag pattern match or a user report. Pending items are locked chats waiting on a decision; the other tabs are the record of what was decided.";

type ReviewStatus = "pending" | "resumed" | "buyer_blocked" | "vendor_blocked" | "kept_locked";
const TABS: { id: ReviewStatus; label: string }[] = [
  { id: "pending", label: "Queue (pending)" },
  { id: "resumed", label: "Resumed" },
  { id: "buyer_blocked", label: "Buyer blocked" },
  { id: "vendor_blocked", label: "Vendor blocked" },
  { id: "kept_locked", label: "Kept locked" },
];

const REVIEW_PAGE = 100;

export default function ChatReview() {
  const ask = useConfirm();
  const role = useRole();
  const qc = useQueryClient();
  const writable = canWrite(role, "chat-review");
  const [tab, setTab] = useUrlState<ReviewStatus>("tab", "pending", TABS.map((t) => t.id));
  // side null: the page couldn't tell who was the buyer (AR2-M2), so the reviewer says so in the dialog.
  const [blocking, setBlocking] = useState<{ review: ReviewRow; side: Side | null; profileId: string; name: string } | null>(
    null,
  );

  const queue = useInfiniteQuery({
    // `tab` is part of the key, so switching tabs refetches rather than
    // rendering the previous tab's rows under the new heading.
    queryKey: ["chat-review", tab],
    refetchOnWindowFocus: true,
    initialPageParam: null as { at: string; id: string } | null,
    // 100 at a time (AR-M19): the closed tabs returned every review ever.
    getNextPageParam: (last: { next: { at: string; id: string } | null }) => last.next,
    queryFn: async ({ pageParam }) => {
      // Ordered by created_at (pending) or reviewed_at (closed tabs), newest
      // first. The RPC returns the four embeds flattened; they are folded back
      // into the shape this page renders. Each marker column is NOT NULL in its
      // own table, so null means "no joined row", which is what a null embed meant.
      const { data: raw, error } = await supabase.rpc("admin_conversation_review_page" as never, {
        p_status: tab,
        p_before_at: pageParam?.at ?? null,
        p_before_id: pageParam?.id ?? null,
        p_limit: REVIEW_PAGE,
      } as never);
      if (error) throw new Error((error as { message: string }).message);
      type PageRow = Database["public"]["Functions"]["admin_conversation_review_list"]["Returns"][number] & { sort_at: string };
      const data = (raw ?? []) as unknown as PageRow[];
      const lastRaw = data[data.length - 1];
      const next = data.length === REVIEW_PAGE && lastRaw ? { at: lastRaw.sort_at, id: lastRaw.id } : null;

      const rows: ReviewRow[] = data.map((r) => ({
        id: r.id,
        source: r.source,
        reported_reason: r.reported_reason,
        created_at: r.created_at,
        conversation_id: r.conversation_id,
        status: r.status,
        reviewed_at: r.reviewed_at,
        reviewed_by: r.reviewed_by,
        reason: r.reason !== null ? { reason: r.reason } : null,
        pattern:
          r.pattern_label !== null ? { label: r.pattern_label, pattern: r.pattern_pattern } : null,
        flagged:
          r.flagged_created_at !== null
            ? {
                id: r.flagged_message_id,
                body: r.flagged_body,
                kind: r.flagged_kind,
                created_at: r.flagged_created_at,
                sender_id: r.flagged_sender_id,
              }
            : null,
        conversation:
          r.conversation_status !== null
            ? {
                id: r.conversation_id,
                status: r.conversation_status,
                user_a: r.conversation_user_a,
                user_b: r.conversation_user_b,
              }
            : null,
      }));
      // reviewed_by is included so the audit tabs can name the admin who
      // decided. It is a profiles id like the participants, so one lookup
      // covers both — fetchParticipants de-duplicates.
      const people = await fetchParticipants(
        rows.flatMap((r) => [
          ...(r.conversation ? [r.conversation.user_a, r.conversation.user_b] : []),
          ...(r.reviewed_by ? [r.reviewed_by] : []),
        ]),
      );
      return { rows, people: people as Map<string, Participant>, next };
    },
  });

  function invalidate() {
    // Prefix key, so resolving an item refreshes the tab it LEFT and the tab it
    // arrived in, not just the one on screen.
    void qc.invalidateQueries({ queryKey: ["chat-review"] });
    void qc.invalidateQueries({ queryKey: ["chats"] });
    void qc.invalidateQueries({ queryKey: ["chat-thread"] });
  }

  /**
   * Resume / keep locked. Both go through resolve_conversation_review() — a
   * client UPDATE of conversations.status matches zero rows under the current
   * RLS and returns success anyway, which would report a resumed chat that is
   * still locked. The RPC raises on every refusal, so `if (error)` is a
   * complete check here (no assertWrote needed).
   */
  const resolve = useMutation({
    mutationFn: async ({ reviewId, verdict }: { reviewId: string; verdict: "resumed" | "kept_locked" }) => {
      const { error } = await supabase.rpc("resolve_conversation_review", {
        p_review_id: reviewId,
        p_verdict: verdict,
        // Whether a verdict REOPENS the thread is explicit at every call site,
        // never inherited. The RPC defaults to false, so "resumed" is the only
        // verdict here that asks for it, and "kept_locked" cannot resume at all
        // (the function refuses, regardless of what is passed).
        p_resume: verdict === "resumed",
      });
      if (error) throw new Error(describeWriteError(error));
    },
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message, { duration: 10000 }),
  });

  /**
   * Block = ONE call, block_account_from_review() (admin completion, Phase 3a).
   *
   * It used to be two requests, set_account_status() then
   * resolve_conversation_review(), and a failure between them left an account
   * suspended with its review still pending. The function locks the review, checks
   * the account is a participant and the reason is an active block reason, then
   * calls the same two functions in one transaction: both land or neither does.
   * set_account_status() is still the only writer of the suspension ledger.
   */
  const block = useMutation({
    mutationFn: async ({
      review,
      side,
      profileId,
      reasonId,
      resume,
    }: {
      review: ReviewRow;
      side: Side;
      profileId: string;
      reasonId: string;
      resume: boolean;
    }) => {
      const { error } = await supabase.rpc("block_account_from_review", {
        p_review_id: review.id,
        p_profile_id: profileId,
        p_side: side,
        p_reason_id: reasonId,
        // `resume` comes from the checkbox in the block dialog. Reopening is
        // safe either way — messages_insert independently requires the SENDER's
        // account to be active, so the party just suspended still cannot post —
        // but it is the reviewer's call whether the OTHER party gets the thread
        // back, so it is asked rather than assumed.
        p_resume: resume,
      });
      if (error) throw new Error(describeWriteError(error));
    },
    onSuccess: () => {
      invalidate();
      setBlocking(null);
    },
    onError: (e: Error) => toast.error(e.message, { duration: 15000 }),
  });

  if (queue.isLoading) {
    return (
      <Page>
        <PageHeader title="Review queue" subtitle={SUBTITLE} />
        <SkeletonList rows={3} height="h-44" />
      </Page>
    );
  }
  if (queue.error) return <ErrorNote message={(queue.error as Error).message} />;

  const pages = queue.data?.pages ?? [];
  const rows = pages.flatMap((p) => p.rows);
  const people = new Map<string, Participant>();
  for (const p of pages) for (const [k, v] of p.people) people.set(k, v);
  const busy = resolve.isPending || block.isPending;
  // Closed tabs are an audit view. The RPC would refuse a second verdict anyway
  // (`and status = 'pending'` -> P0002), so hiding the buttons here is honesty
  // about a rule the database already enforces, not the rule itself.
  const pendingTab = tab === "pending";

  return (
    <Page>
      <PageHeader title="Review queue" subtitle={SUBTITLE} />

      {!writable && <ReadOnlyBanner reason={readOnlyReason(role, "chat-review")} />}

      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      {pendingTab ? (
        <Explainer className="mb-4">
          <span className="font-medium text-ink">Resume</span> unlocks the chat and closes the
          review. <span className="font-medium text-ink">Keep locked</span> closes the review and leaves
          the chat locked, for the &ldquo;seen, still deciding&rdquo; case, so items do not sit in
          the queue forever. <span className="font-medium text-ink">Block</span> suspends that
          participant's account against this review on the audit ledger, and asks whether to reopen
          the chat for the other party.
        </Explainer>
      ) : (
        <Explainer className="mb-4">
          Closed reviews, newest decision first. Read-only: a decision is recorded once, and a second one on the same
          review is refused, so two admins can't overwrite each other.
        </Explainer>
      )}

      {rows.length === 0 ? (
        <Empty>{pendingTab ? "Nothing waiting for review." : "No reviews closed this way yet."}</Empty>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => {
            const conv = r.conversation;
            const sides = conv ? resolveSides(conv.user_a, conv.user_b, people) : null;
            const sender = r.flagged ? people.get(r.flagged.sender_id) : undefined;

            return (
              <Card key={r.id} className="transition-shadow hover:shadow-card-hover">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-[16rem] flex-1">
                    {/* Why it is here. */}
                    <div className="mb-2 flex flex-wrap items-center gap-1.5">
                      {r.source === "regex_flag" ? (
                        <>
                          <Regex size={14} className="text-ink-muted" />
                          <span className="text-sm font-semibold text-ink">
                            {r.pattern?.label ?? "Matched a flag pattern (pattern since deleted)"}
                          </span>
                          <Badge tone="caution">pattern match</Badge>
                        </>
                      ) : (
                        <>
                          <MessageSquareWarning size={14} className="text-ink-muted" />
                          <span className="text-sm font-semibold text-ink">
                            {r.reported_reason ?? "User reported"}
                          </span>
                          <Badge tone="info">user report</Badge>
                        </>
                      )}
                    </div>

                    {/* Who. */}
                    <div className="mb-2 text-xs text-ink-muted">
                      {conv ? (
                        sides?.resolved ? (
                          <>
                            <span className="font-medium text-ink">
                              {participantLabel(sides.buyer, sides.buyerId!)}
                            </span>{" "}
                            (buyer) ↔{" "}
                            <span className="font-medium text-ink">
                              {participantLabel(sides.vendor, sides.vendorId!)}
                            </span>{" "}
                            (vendor)
                          </>
                        ) : (
                          <>
                            <span className="font-medium text-ink">
                              {participantLabel(people.get(conv.user_a), conv.user_a)}
                            </span>{" "}
                            ↔{" "}
                            <span className="font-medium text-ink">
                              {participantLabel(people.get(conv.user_b), conv.user_b)}
                            </span>
                          </>
                        )
                      ) : (
                        <span className="text-ink-faint">Conversation not visible.</span>
                      )}
                      <span className="ml-1">· raised {format(new Date(r.created_at), "d MMM yyyy, HH:mm")}</span>
                    </div>

                    {/* The flagged message. */}
                    <div className="rounded-lg border border-line bg-surface-2 px-3 py-2">
                      <div className="mb-1 text-2xs text-ink-faint">
                        {r.flagged
                          ? `${participantLabel(sender, r.flagged.sender_id)} · ${format(
                              new Date(r.flagged.created_at),
                              "d MMM yyyy, HH:mm",
                            )}`
                          : "Flagged message"}
                      </div>
                      <p className="whitespace-pre-wrap break-words text-sm text-ink">
                        {r.flagged?.body ?? (
                          <span className="text-ink-faint">
                            {r.flagged
                              ? `No text. This is a "${r.flagged.kind}" message.`
                              : r.source === "user_report"
                                ? "No single message: the chat was reported as a whole. Open the chat to read it."
                                : "The message that matched was deleted with its sender's account, so only the pattern is left."}
                          </span>
                        )}
                      </p>
                    </div>

                    {r.source === "regex_flag" && r.pattern?.pattern && (
                      <p className="mt-1.5 font-mono text-2xs text-ink-faint">
                        matched: {r.pattern.pattern}
                      </p>
                    )}

                    <Link
                      to={`/chats/${r.conversation_id}`}
                      className="mt-2 inline-block text-xs text-ink-muted underline hover:text-ink"
                    >
                      Read the whole thread
                    </Link>
                  </div>

                  {/* Actions — pending only. Closed tabs show the verdict instead. */}
                  {!pendingTab ? (
                    <div className="w-full sm:w-44">
                      <StatusBadge status={r.status} dot={false} />
                      <p className="mt-2 text-2xs leading-snug text-ink-muted">
                        {r.reviewed_at
                          ? `Decided ${format(new Date(r.reviewed_at), "d MMM yyyy, HH:mm")}`
                          : "Decision time not recorded"}
                        {r.reviewed_by && ` by ${participantLabel(people.get(r.reviewed_by), r.reviewed_by)}`}
                      </p>
                      {/*
                        The ADMIN's verdict, from chat_block_reasons. Rendered
                        separately from reported_reason above, and never in its
                        place: seeing where a reporter and a reviewer disagreed
                        is the entire point of keeping both.
                      */}
                      {r.reason && (
                        <p className="mt-1.5 text-2xs leading-snug text-ink">
                          <span className="text-ink-faint">Verdict reason: </span>
                          {r.reason.reason}
                        </p>
                      )}
                      <p className="mt-2 text-2xs text-ink-faint">
                        Chat is currently {conv?.status ?? "unknown"}.
                      </p>
                    </div>
                  ) : (
                  <div className="flex w-full flex-col gap-1.5 sm:w-44">
                    <Button
                      variant="primary"
                      disabled={!writable || busy}
                      onClick={() => {
                        void ask({
                          title: "Resume this chat?",
                          message: 'Both participants can message again, and the review closes as "resumed".',
                          confirmLabel: "Resume chat",
                        }).then((ok) => {
                          if (!ok) return;
                          resolve.mutate(
                            { reviewId: r.id, verdict: "resumed" },
                            { onSuccess: () => toast.success("Chat resumed") },
                          );
                        });
                      }}
                    >
                      Resume
                    </Button>
                    {sides?.resolved ? (
                      <>
                        <Button
                          variant="danger"
                          disabled={!writable || busy}
                          onClick={() =>
                            setBlocking({
                              review: r,
                              side: "buyer",
                              profileId: sides.buyerId!,
                              name: participantLabel(sides.buyer, sides.buyerId!),
                            })
                          }
                        >
                          Block buyer
                        </Button>
                        <Button
                          variant="danger"
                          disabled={!writable || busy}
                          onClick={() =>
                            setBlocking({
                              review: r,
                              side: "vendor",
                              profileId: sides.vendorId!,
                              name: participantLabel(sides.vendor, sides.vendorId!),
                            })
                          }
                        >
                          Block vendor
                        </Button>
                      </>
                    ) : (
                      conv &&
                      [conv.user_a, conv.user_b].map((id) => {
                        const name = participantLabel(people.get(id), id);
                        return (
                          <Button
                            key={id}
                            variant="danger"
                            disabled={!writable || busy}
                            onClick={() => setBlocking({ review: r, side: null, profileId: id, name })}
                          >
                            Block {name}
                          </Button>
                        );
                      })
                    )}
                    <Button
                      disabled={!writable || busy}
                      onClick={() =>
                        resolve.mutate(
                          { reviewId: r.id, verdict: "kept_locked" },
                          { onSuccess: () => toast.success("Review closed. The chat stays locked.") },
                        )
                      }
                    >
                      Keep locked
                    </Button>

                    {conv && !sides?.resolved && (
                      <p className="text-2xs leading-snug text-ink-muted">
                        Both or neither of them have a seller profile, so their roles aren't shown: when you block one,
                        say whether they were the buyer or the seller in this chat.
                      </p>
                    )}
                  </div>
                  )}
                </div>
              </Card>
            );
          })}
          {queue.hasNextPage && (
            <div className="flex justify-center pt-1">
              <Button disabled={queue.isFetchingNextPage} onClick={() => void queue.fetchNextPage()}>
                {queue.isFetchingNextPage ? "Loading…" : "Load more"}
              </Button>
            </div>
          )}
        </div>
      )}

      <ReasonPicker
        open={blocking !== null}
        title={blocking?.side ? `Block ${blocking.side}: ${blocking.name}` : `Block ${blocking?.name ?? ""}`}
        confirmLabel={blocking?.side ? `Suspend ${blocking.side}` : "Suspend account"}
        description={
          blocking?.side
            ? `Suspends ${blocking.name} and closes this review as ${blocking.side === "buyer" ? "buyer_blocked" : "vendor_blocked"}.`
            : `Suspends ${blocking?.name ?? "this account"} and closes this review as buyer or vendor blocked, as you choose below.`
        }
        busy={block.isPending}
        askSide={blocking !== null && blocking.side === null}
        resumeOption={{
          label: blocking?.side
            ? `Reopen the chat for the ${blocking.side === "buyer" ? "vendor" : "buyer"}`
            : "Reopen the chat for the other person",
          hint:
            "Safe either way: the suspended account cannot send regardless, because " +
            "messages_insert checks the sender's own status. Leave this off if the whole " +
            "thread should stay closed.",
        }}
        onClose={() => setBlocking(null)}
        onConfirm={(reasonId, resume, chosenSide) =>
          blocking &&
          (blocking.side ?? chosenSide) &&
          block.mutate(
            {
              review: blocking.review,
              side: (blocking.side ?? chosenSide)!,
              profileId: blocking.profileId,
              reasonId,
              resume,
            },
            { onSuccess: () => toast.success(`${blocking.name} suspended · review closed`) },
          )
        }
      />
    </Page>
  );
}
