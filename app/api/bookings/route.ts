import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { payments, slotBookings } from "@/db/schema";
import { getCurrentUser, isBotLinked } from "@/lib/auth";
import { assertValidSlot, InvalidSlotError } from "@/lib/slots";
import {
  DEPOSIT_AMOUNT_KOPEKS,
  DEPOSIT_AMOUNT_RUB,
  DEPOSITS_ENABLED,
  SESSION_DURATION_MINUTES,
} from "@/lib/config";
import { createDepositPayment } from "@/lib/yookassa";
import { attemptMatch } from "@/lib/matching";
import { notifyMatch } from "@/lib/notifications";
import { checkRateLimit } from "@/lib/rate-limit";

const BOOKING_RATE_LIMIT = 10;
const BOOKING_RATE_WINDOW_SECONDS = 60 * 60;

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (user.isBanned) {
    return NextResponse.json({ error: "banned" }, { status: 403 });
  }
  if (!isBotLinked(user)) {
    return NextResponse.json({ error: "bot_not_linked" }, { status: 403 });
  }
  if (!checkRateLimit("bookings-create", user.id, BOOKING_RATE_LIMIT, BOOKING_RATE_WINDOW_SECONDS)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const slotStartAtRaw = body?.slotStartAt;
  if (typeof slotStartAtRaw !== "string") {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const slotStartAt = new Date(slotStartAtRaw);
  try {
    assertValidSlot(slotStartAt);
  } catch (err) {
    if (err instanceof InvalidSlotError) {
      return NextResponse.json({ error: "invalid_slot", message: err.message }, { status: 400 });
    }
    throw err;
  }

  try {
    if (DEPOSITS_ENABLED) {
      const confirmationUrl = await createPaidBooking(user.id, slotStartAt);
      return NextResponse.json({ status: "payment_required", confirmationUrl });
    }

    const bookingId = await createFreeBooking(user.id, slotStartAt);
    const match = await attemptMatch(bookingId);
    if (match) await notifyMatch(match.session, match.bookingA, match.bookingB);
    return NextResponse.json({ status: "queued", bookingId, matched: Boolean(match) });
  } catch (err) {
    if (isUniqueViolation(err)) {
      return NextResponse.json({ error: "already_booked" }, { status: 409 });
    }
    throw err;
  }
}

async function createFreeBooking(userId: string, slotStartAt: Date): Promise<string> {
  const [booking] = await db
    .insert(slotBookings)
    .values({
      userId,
      slotStartAt,
      durationMinutes: SESSION_DURATION_MINUTES,
      status: "queued",
    })
    .returning();
  return booking.id;
}

async function createPaidBooking(userId: string, slotStartAt: Date): Promise<string> {
  return db.transaction(async (tx) => {
    const [booking] = await tx
      .insert(slotBookings)
      .values({ userId, slotStartAt, durationMinutes: SESSION_DURATION_MINUTES })
      .returning();

    const [payment] = await tx
      .insert(payments)
      .values({ userId, bookingId: booking.id, amountKopeks: DEPOSIT_AMOUNT_KOPEKS })
      .returning();

    await tx
      .update(slotBookings)
      .set({ paymentId: payment.id, updatedAt: sql`now()` })
      .where(eq(slotBookings.id, booking.id));

    const appBaseUrl = process.env.APP_BASE_URL ?? "";
    const { id: yookassaPaymentId, confirmationUrl } = await createDepositPayment({
      amountRub: DEPOSIT_AMOUNT_RUB,
      description: `Депозит за сессию Focus Buddy — ${slotStartAt.toISOString()}`,
      returnUrl: `${appBaseUrl}/book/${booking.id}`,
      metadata: { paymentId: payment.id },
    });

    await tx.update(payments).set({ yookassaPaymentId }).where(eq(payments.id, payment.id));

    return confirmationUrl;
  });
}

function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && (err as { code?: string }).code === "23505";
}
