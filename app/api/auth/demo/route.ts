import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, slotBookings, users } from "@/db/schema";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/lib/session";

const DEMO_TG_ID = 900000001;
const PARTNER_TG_ID = 900000002;

export async function POST() {
  try {
    // 1. Upsert demo guest user (bot-linked so booking works immediately)
    let [demoUser] = await db
      .select()
      .from(users)
      .where(eq(users.telegramUserId, DEMO_TG_ID))
      .limit(1);

    if (!demoUser) {
      [demoUser] = await db
        .insert(users)
        .values({
          telegramUserId: DEMO_TG_ID,
          telegramUsername: "demo_guest",
          telegramFirstName: "Гость",
          telegramChatId: DEMO_TG_ID,
          completedSessionsCount: 4,
        })
        .returning();
    }

    // 2. Upsert demo partner
    let [partnerUser] = await db
      .select()
      .from(users)
      .where(eq(users.telegramUserId, PARTNER_TG_ID))
      .limit(1);

    if (!partnerUser) {
      [partnerUser] = await db
        .insert(users)
        .values({
          telegramUserId: PARTNER_TG_ID,
          telegramUsername: "elena_focus",
          telegramFirstName: "Елена",
          telegramChatId: PARTNER_TG_ID,
          completedSessionsCount: 12,
        })
        .returning();
    }

    // 3. Seed realistic bookings + 1 open matched session if empty
    const existing = await db
      .select({ id: slotBookings.id })
      .from(slotBookings)
      .where(eq(slotBookings.userId, demoUser.id))
      .limit(1);

    if (existing.length === 0) {
      const now = Date.now();
      const openSlot = new Date(now + 2 * 60_000); // opens right now!
      const nextSlot = new Date(now + 3 * 60 * 60_000);
      const pastSlot = new Date(now - 24 * 60 * 60_000);

      const [bA] = await db
        .insert(slotBookings)
        .values({
          userId: demoUser.id,
          slotStartAt: openSlot,
          durationMinutes: 50,
          status: "matched",
        })
        .returning();

      const [bB] = await db
        .insert(slotBookings)
        .values({
          userId: partnerUser.id,
          slotStartAt: openSlot,
          durationMinutes: 50,
          status: "matched",
        })
        .returning();

      const [sess] = await db
        .insert(sessions)
        .values({
          slotStartAt: openSlot,
          durationMinutes: 50,
          jitsiRoomSlug: `focusbuddy-demo-${bA.id.slice(0, 8)}`,
          bookingAId: bA.id,
          bookingBId: bB.id,
          status: "scheduled",
        })
        .returning();

      await db
        .update(slotBookings)
        .set({ sessionId: sess.id })
        .where(eq(slotBookings.id, bA.id));
      await db
        .update(slotBookings)
        .set({ sessionId: sess.id })
        .where(eq(slotBookings.id, bB.id));

      await db.insert(slotBookings).values([
        {
          userId: demoUser.id,
          slotStartAt: nextSlot,
          durationMinutes: 50,
          status: "queued",
        },
        {
          userId: demoUser.id,
          slotStartAt: pastSlot,
          durationMinutes: 50,
          status: "completed",
        },
      ]);
    }

    const token = await createSessionToken(demoUser.id);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions);
    return res;
  } catch (err) {
    console.error("Demo auth failed:", err);
    return NextResponse.json({ error: "demo_failed" }, { status: 500 });
  }
}
