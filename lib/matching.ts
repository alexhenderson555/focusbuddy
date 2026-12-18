import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { sessions, slotBookings } from "@/db/schema";
import { createJitsiRoomSlug } from "@/lib/jitsi";

export interface MatchResult {
  session: typeof sessions.$inferSelect;
  bookingA: typeof slotBookings.$inferSelect;
  bookingB: typeof slotBookings.$inferSelect;
}

/**
 * Tries to pair a single queued booking with another queued booking for the
 * same slot. Uses SELECT ... FOR UPDATE SKIP LOCKED instead of a queue
 * service — under concurrent attempts for the same slot, losers just skip
 * the locked candidate row rather than blocking or double-booking it.
 */
export async function attemptMatch(bookingId: string): Promise<MatchResult | null> {
  return db.transaction(async (tx) => {
    const [booking] = await tx
      .select()
      .from(slotBookings)
      .where(eq(slotBookings.id, bookingId))
      .for("update");

    if (!booking || booking.status !== "queued") return null;

    const [partner] = await tx
      .select()
      .from(slotBookings)
      .where(
        and(
          eq(slotBookings.status, "queued"),
          eq(slotBookings.slotStartAt, booking.slotStartAt),
          ne(slotBookings.userId, booking.userId),
        ),
      )
      .orderBy(asc(slotBookings.createdAt))
      .limit(1)
      .for("update", { skipLocked: true });

    if (!partner) return null;

    const [session] = await tx
      .insert(sessions)
      .values({
        slotStartAt: booking.slotStartAt,
        durationMinutes: booking.durationMinutes,
        jitsiRoomSlug: createJitsiRoomSlug(),
        bookingAId: booking.id,
        bookingBId: partner.id,
      })
      .returning();

    await tx
      .update(slotBookings)
      .set({ status: "matched", sessionId: session.id, updatedAt: sql`now()` })
      .where(inArray(slotBookings.id, [booking.id, partner.id]));

    return { session, bookingA: booking, bookingB: partner };
  });
}
