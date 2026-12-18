import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { sessions, slotBookings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { jitsiRoomUrl } from "@/lib/jitsi";
import { JOIN_WINDOW_EARLY_MINUTES, SETTLEMENT_GRACE_MINUTES } from "@/lib/config";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const [session] = await db.select().from(sessions).where(eq(sessions.id, id)).limit(1);
  if (!session) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const [ownBooking] = await db
    .select()
    .from(slotBookings)
    .where(and(eq(slotBookings.sessionId, session.id), eq(slotBookings.userId, user.id)))
    .limit(1);

  if (!ownBooking) {
    return NextResponse.json({ error: "not_a_participant" }, { status: 403 });
  }

  // The join-beacon is what settlement trusts for refund/no-show — without a
  // time window, hitting this endpoint right after booking (long before the
  // call) would fraudulently mark attendance with nobody ever on the call.
  const earliestJoin = new Date(session.slotStartAt.getTime() - JOIN_WINDOW_EARLY_MINUTES * 60_000);
  const latestJoin = new Date(
    session.slotStartAt.getTime() + (session.durationMinutes + SETTLEMENT_GRACE_MINUTES) * 60_000,
  );
  const now = new Date();
  if (now < earliestJoin) {
    return NextResponse.json({ error: "too_early" }, { status: 400 });
  }
  if (now > latestJoin) {
    return NextResponse.json({ error: "too_late" }, { status: 400 });
  }

  const isBookingA = session.bookingAId === ownBooking.id;
  await db
    .update(sessions)
    .set(
      isBookingA
        ? { userAJoinedAt: sql`coalesce(${sessions.userAJoinedAt}, now())` }
        : { userBJoinedAt: sql`coalesce(${sessions.userBJoinedAt}, now())` },
    )
    .where(eq(sessions.id, session.id));

  return NextResponse.json({ roomUrl: jitsiRoomUrl(session.jitsiRoomSlug) });
}
