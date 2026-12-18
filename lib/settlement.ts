import { and, eq, inArray, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { sessions, slotBookings, users } from "@/db/schema";
import { refundPayment } from "@/lib/payments";
import { DEPOSITS_ENABLED, NO_SHOW_BAN_THRESHOLD, SESSION_DURATION_MINUTES, SETTLEMENT_GRACE_MINUTES } from "@/lib/config";

type SessionRow = typeof sessions.$inferSelect;
type BookingRow = typeof slotBookings.$inferSelect;

/**
 * Settles every session whose call window has passed: marks each side
 * completed/no-show from the join-beacon timestamps, updates no-show/streak
 * counters, bans past the threshold, and (once deposits are enabled)
 * refunds attendees while leaving no-shows' deposits forfeited.
 *
 * Every booking uses the same fixed SESSION_DURATION_MINUTES (the slot grid
 * has no per-session variable duration yet), so the cutoff can be computed
 * once instead of per row.
 */
export async function settlementSweep(): Promise<number> {
  const cutoff = new Date(Date.now() - (SESSION_DURATION_MINUTES + SETTLEMENT_GRACE_MINUTES) * 60_000);

  const claimed = await db
    .update(sessions)
    .set({ settledAt: sql`now()` })
    .where(and(eq(sessions.status, "scheduled"), isNull(sessions.settledAt), lte(sessions.slotStartAt, cutoff)))
    .returning();

  for (const session of claimed) {
    await settleSession(session);
  }

  return claimed.length;
}

async function settleSession(session: SessionRow): Promise<void> {
  const bookings = await db
    .select()
    .from(slotBookings)
    .where(inArray(slotBookings.id, [session.bookingAId, session.bookingBId]));

  const bookingA = bookings.find((b) => b.id === session.bookingAId);
  const bookingB = bookings.find((b) => b.id === session.bookingBId);
  if (!bookingA || !bookingB) return;

  const aJoined = session.userAJoinedAt != null;
  const bJoined = session.userBJoinedAt != null;

  await settleBooking(bookingA, aJoined);
  await settleBooking(bookingB, bJoined);

  const status = aJoined && bJoined ? "completed" : aJoined || bJoined ? "partial_no_show" : "both_no_show";
  await db.update(sessions).set({ status, updatedAt: sql`now()` }).where(eq(sessions.id, session.id));
}

async function settleBooking(booking: BookingRow, joined: boolean): Promise<void> {
  await db
    .update(slotBookings)
    .set({ status: joined ? "completed" : "no_show", updatedAt: sql`now()` })
    .where(eq(slotBookings.id, booking.id));

  if (joined) {
    await db
      .update(users)
      .set({ completedSessionsCount: sql`${users.completedSessionsCount} + 1` })
      .where(eq(users.id, booking.userId));

    if (DEPOSITS_ENABLED && booking.paymentId) {
      await refundPayment(booking.paymentId);
    }
    return;
  }

  const [updated] = await db
    .update(users)
    .set({ noShowCount: sql`${users.noShowCount} + 1` })
    .where(eq(users.id, booking.userId))
    .returning();

  if (updated && updated.noShowCount >= NO_SHOW_BAN_THRESHOLD) {
    await db.update(users).set({ isBanned: true }).where(eq(users.id, booking.userId));
  }
  // DEPOSITS_ENABLED: deliberately no refund call — the captured deposit
  // stays forfeited as a platform fee (payout to the wronged partner is
  // out of scope for v1, see plan).
}
