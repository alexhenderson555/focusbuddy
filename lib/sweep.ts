import { and, eq, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { sessions, slotBookings } from "@/db/schema";
import { attemptMatch } from "@/lib/matching";
import { notifyMatch, notifyReminder, notifyUnmatchedRefund } from "@/lib/notifications";
import { refundPayment } from "@/lib/payments";
import { jitsiRoomUrl } from "@/lib/jitsi";
import { DEPOSITS_ENABLED, REMINDER_MINUTES_BEFORE, UNMATCHED_REFUND_LEAD_MINUTES } from "@/lib/config";

/** Backstop for the synchronous match attempt on booking creation — catches
 * races and any booking that came in before its would-be partner did. */
export async function matchSweep(): Promise<number> {
  const queued = await db
    .select({ id: slotBookings.id })
    .from(slotBookings)
    .where(eq(slotBookings.status, "queued"));

  let matched = 0;
  for (const { id } of queued) {
    const match = await attemptMatch(id);
    if (match) {
      matched++;
      await notifyMatch(match.session, match.bookingA, match.bookingB);
    }
  }
  return matched;
}

/** A booking still unpaired this close to its slot has no partner coming —
 * refund and let the user pick another time instead of leaving them hanging. */
export async function unmatchedRefundSweep(): Promise<number> {
  const threshold = new Date(Date.now() + UNMATCHED_REFUND_LEAD_MINUTES * 60_000);

  const claimed = await db
    .update(slotBookings)
    .set({ status: "refunded" })
    .where(and(eq(slotBookings.status, "queued"), lte(slotBookings.slotStartAt, threshold)))
    .returning();

  for (const booking of claimed) {
    if (DEPOSITS_ENABLED && booking.paymentId) {
      await refundPayment(booking.paymentId);
    }
    await notifyUnmatchedRefund(booking);
  }

  return claimed.length;
}

/** Sends the T-15min reminder exactly once per session (claimed via
 * reminderSentAt so a sweep overlap can't double-send it). */
export async function reminderSweep(): Promise<number> {
  const threshold = new Date(Date.now() + REMINDER_MINUTES_BEFORE * 60_000);

  const claimed = await db
    .update(sessions)
    .set({ reminderSentAt: new Date() })
    .where(
      and(
        eq(sessions.status, "scheduled"),
        isNull(sessions.reminderSentAt),
        lte(sessions.slotStartAt, threshold),
      ),
    )
    .returning();

  for (const session of claimed) {
    const bookings = await db
      .select()
      .from(slotBookings)
      .where(eq(slotBookings.sessionId, session.id));

    const roomUrl = jitsiRoomUrl(session.jitsiRoomSlug);
    await Promise.all(bookings.map((booking) => notifyReminder(booking, roomUrl)));
  }

  return claimed.length;
}
