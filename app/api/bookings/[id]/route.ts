import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { sessions, slotBookings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { refundPayment } from "@/lib/payments";
import { notifyPartnerCanceled } from "@/lib/notifications";
import { CANCEL_MIN_NOTICE_MINUTES, DEPOSITS_ENABLED } from "@/lib/config";
import { CANCELABLE_STATUSES } from "@/lib/booking-status";

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const [booking] = await db.select().from(slotBookings).where(eq(slotBookings.id, id)).limit(1);
  if (!booking || booking.userId !== user.id) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const cutoff = new Date(booking.slotStartAt.getTime() - CANCEL_MIN_NOTICE_MINUTES * 60_000);
  if (new Date() > cutoff) {
    return NextResponse.json({ error: "too_late_to_cancel" }, { status: 400 });
  }

  const [claimed] = await db
    .update(slotBookings)
    .set({ status: "canceled", updatedAt: sql`now()` })
    .where(and(eq(slotBookings.id, booking.id), inArray(slotBookings.status, CANCELABLE_STATUSES)))
    .returning();

  if (!claimed) {
    return NextResponse.json({ error: "cannot_cancel" }, { status: 400 });
  }

  if (DEPOSITS_ENABLED && claimed.paymentId) {
    await refundPayment(claimed.paymentId);
  }

  if (claimed.sessionId) {
    await cancelPartnerSide(claimed);
  }

  return NextResponse.json({ ok: true });
}

/** Cancelling a matched booking strands whoever was paired with you — cancel
 * their side too, refund them, and let them know so they can rebook instead
 * of just being stood up with no explanation. */
async function cancelPartnerSide(claimed: typeof slotBookings.$inferSelect): Promise<void> {
  const [session] = await db.select().from(sessions).where(eq(sessions.id, claimed.sessionId!)).limit(1);
  if (!session || session.status !== "scheduled") return;

  const partnerBookingId = session.bookingAId === claimed.id ? session.bookingBId : session.bookingAId;

  const [partnerBooking] = await db
    .update(slotBookings)
    .set({ status: "canceled", updatedAt: sql`now()` })
    .where(and(eq(slotBookings.id, partnerBookingId), eq(slotBookings.status, "matched")))
    .returning();

  await db.update(sessions).set({ status: "canceled", updatedAt: sql`now()` }).where(eq(sessions.id, session.id));

  if (!partnerBooking) return;
  if (DEPOSITS_ENABLED && partnerBooking.paymentId) {
    await refundPayment(partnerBooking.paymentId);
  }
  await notifyPartnerCanceled(partnerBooking);
}
